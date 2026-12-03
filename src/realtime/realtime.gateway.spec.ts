import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';
import { Repository } from 'typeorm';
import { RefreshSession } from '../auth/entities/refresh-session.entity';
import { AdminRole } from '../common/constants/roles.constant';
import { RealtimeGateway } from './realtime.gateway';

describe('RealtimeGateway Security & Room Isolation', () => {
  const mockJwtService = {
    verifyAsync: jest.fn(),
  } as unknown as JwtService;

  const mockConfigService = {
    get: jest.fn((key: string, defaultVal?: unknown) => {
      if (key === 'cors.origins') return ['https://rjf.example.org'];
      return defaultVal;
    }),
    getOrThrow: jest.fn(() => 'test-access-secret'),
  } as unknown as ConfigService;

  const mockSessionRepo = {
    findOne: jest.fn(),
  } as unknown as Repository<RefreshSession>;

  function createMockSocket(overrides: {
    origin?: string;
    token?: string;
    cookie?: string;
  }) {
    return {
      handshake: {
        headers: {
          ...(overrides.origin ? { origin: overrides.origin } : {}),
          ...(overrides.cookie ? { cookie: overrides.cookie } : {}),
        },
        auth: overrides.token ? { token: overrides.token } : {},
      },
      data: {},
      join: jest.fn().mockResolvedValue(undefined),
      disconnect: jest.fn(),
    } as unknown as Socket;
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('disconnects connections from disallowed origins', async () => {
    const gateway = new RealtimeGateway(
      mockJwtService,
      mockConfigService,
      mockSessionRepo,
    );
    const socket = createMockSocket({ origin: 'https://evil.example.com' });

    await gateway.handleConnection(socket);

    expect(socket.disconnect).toHaveBeenCalledWith(true);
    expect(socket.join).not.toHaveBeenCalled();
  });

  it('joins public room only for unauthenticated clients from allowed origin', async () => {
    const gateway = new RealtimeGateway(
      mockJwtService,
      mockConfigService,
      mockSessionRepo,
    );
    const socket = createMockSocket({ origin: 'https://rjf.example.org' });

    await gateway.handleConnection(socket);

    expect(socket.join).toHaveBeenCalledTimes(1);
    expect(socket.join).toHaveBeenCalledWith('public');
    expect(socket.data.isAdmin).toBe(false);
  });

  it('allows valid SUPER_ADMIN with active DB session to join admin room', async () => {
    (mockJwtService.verifyAsync as jest.Mock).mockResolvedValue({
      type: 'access',
      role: AdminRole.SUPER_ADMIN,
      sub: 'admin-1',
      sid: 'session-1',
    });
    (mockSessionRepo.findOne as jest.Mock).mockResolvedValue({
      id: 'session-1',
    });

    const gateway = new RealtimeGateway(
      mockJwtService,
      mockConfigService,
      mockSessionRepo,
    );
    const socket = createMockSocket({
      origin: 'https://rjf.example.org',
      cookie: 'rjf_access_token=valid.jwt.token',
    });

    await gateway.handleConnection(socket);

    expect(socket.join).toHaveBeenCalledWith('public');
    expect(socket.join).toHaveBeenCalledWith('admin');
    expect(socket.data.isAdmin).toBe(true);
  });

  it('rejects join-admin when session is revoked or token is invalid', async () => {
    (mockJwtService.verifyAsync as jest.Mock).mockResolvedValue({
      type: 'access',
      role: AdminRole.SUPER_ADMIN,
      sub: 'admin-1',
      sid: 'revoked-session',
    });
    (mockSessionRepo.findOne as jest.Mock).mockResolvedValue(null);

    const gateway = new RealtimeGateway(
      mockJwtService,
      mockConfigService,
      mockSessionRepo,
    );
    const socket = createMockSocket({ token: 'revoked.jwt.token' });

    const res = await gateway.handleJoinAdmin(socket);

    expect(res).toEqual({ joined: false });
    expect(socket.join).not.toHaveBeenCalledWith('admin');
  });
});
