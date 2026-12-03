import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { RefreshSession } from '../auth/entities/refresh-session.entity';
import { AccessTokenPayload } from '../auth/strategies/jwt.strategy';
import { ACCESS_TOKEN_COOKIE } from '../common/constants/cookies.constant';
import { AdminRole } from '../common/constants/roles.constant';

const PUBLIC_ROOM = 'public';
const ADMIN_ROOM = 'admin';

function parseCookieHeader(
  cookieHeader: string | undefined,
): Record<string, string> {
  if (!cookieHeader) {
    return {};
  }
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const value = part.slice(idx + 1).trim();
      result[key] = decodeURIComponent(value);
    }
  }
  return result;
}

@WebSocketGateway({
  namespace: '/realtime',
})
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRepository(RefreshSession)
    private readonly sessionRepo: Repository<RefreshSession>,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    const origin = client.handshake.headers?.origin;
    const allowedOrigins = this.configService.get<string[]>('cors.origins', []);
    if (origin && !allowedOrigins.includes(origin)) {
      this.logger.warn(`Blocked WebSocket connection from origin=${origin}`);
      client.disconnect(true);
      return;
    }

    await client.join(PUBLIC_ROOM);
    client.data.isAdmin = false;

    const token = this.extractTokenFromSocket(client);
    if (token) {
      const isAdmin = await this.verifyAdminToken(token);
      if (isAdmin) {
        await client.join(ADMIN_ROOM);
        client.data.isAdmin = true;
      }
    }
  }

  handleDisconnect(_client: Socket): void {
    // Socket.IO cleans up room membership automatically
  }

  @SubscribeMessage('join-admin')
  async handleJoinAdmin(client: Socket): Promise<{ joined: boolean }> {
    const token = this.extractTokenFromSocket(client);
    if (!token) {
      return { joined: false };
    }
    const isAdmin = await this.verifyAdminToken(token);
    if (!isAdmin) {
      return { joined: false };
    }
    await client.join(ADMIN_ROOM);
    client.data.isAdmin = true;
    return { joined: true };
  }

  emitPublicContentUpdated(
    section:
      | 'hero'
      | 'donation-funds'
      | 'payment-methods'
      | 'beneficiary-stories'
      | 'activities'
      | 'advisors',
    meta?: { id?: string; slug?: string },
  ): void {
    if (!this.server) return;
    this.server.to(PUBLIC_ROOM).emit('public:content-updated', {
      section,
      ...meta,
      timestamp: new Date().toISOString(),
    });
  }

  emitPublicContentDeleted(
    section:
      | 'hero'
      | 'donation-funds'
      | 'payment-methods'
      | 'beneficiary-stories'
      | 'activities'
      | 'advisors',
    meta?: { id?: string; slug?: string },
  ): void {
    if (!this.server) return;
    this.server.to(PUBLIC_ROOM).emit('public:content-deleted', {
      section,
      ...meta,
      timestamp: new Date().toISOString(),
    });
  }

  emitAdminDonationCreated(payload: {
    id: string;
    fundId: string;
    amount: string;
    status: string;
    createdAt: Date;
  }): void {
    if (!this.server) return;
    this.server.to(ADMIN_ROOM).emit('admin:donation-created', payload);
  }

  emitAdminDonationStatusChanged(payload: {
    id: string;
    status: string;
    reviewedAt: Date | null;
  }): void {
    if (!this.server) return;
    this.server.to(ADMIN_ROOM).emit('admin:donation-status-changed', payload);
  }

  private extractTokenFromSocket(client: Socket): string | null {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.length > 0) {
      return authToken;
    }

    const authHeader = client.handshake.headers?.authorization;
    if (
      typeof authHeader === 'string' &&
      authHeader.startsWith('Bearer ')
    ) {
      return authHeader.slice(7);
    }

    const cookies = parseCookieHeader(client.handshake.headers?.cookie);
    if (cookies[ACCESS_TOKEN_COOKIE]) {
      return cookies[ACCESS_TOKEN_COOKIE];
    }

    return null;
  }

  private async verifyAdminToken(token: string): Promise<boolean> {
    try {
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(
        token,
        {
          secret: this.configService.getOrThrow<string>('jwt.accessSecret'),
        },
      );
      if (
        payload.type !== 'access' ||
        payload.role !== AdminRole.SUPER_ADMIN ||
        !payload.sid ||
        !payload.sub
      ) {
        return false;
      }

      const activeSession = await this.sessionRepo.findOne({
        where: {
          id: payload.sid,
          adminUserId: payload.sub,
          revokedAt: IsNull(),
          expiresAt: MoreThan(new Date()),
        },
      });
      return Boolean(activeSession);
    } catch (error) {
      this.logger.debug(
        `Rejected WebSocket admin authentication: ${error instanceof Error ? error.message : 'invalid'}`,
      );
      return false;
    }
  }
}
