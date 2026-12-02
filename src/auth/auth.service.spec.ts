import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { AuthRepository } from './auth.repository';
import { UserService } from 'src/user/user.service';
import { UserRoleService } from 'src/user-role/user-role.service';
import { PasswordValidator } from './helper/password-validator.helper';
import { HashPassword } from './helper/hash-password.helper';
import { CustomException } from 'src/exceptions/custom-exception';
import { ErrorCodes } from 'src/exceptions/error-codes';
import { ResponseCodes } from 'src/responses/response-codes';
import { Role } from 'src/role/guard/role.enum';

describe('AuthService', () => {
  let service: AuthService;
  let authRepository: Record<string, jest.Mock>;
  let userService: { findByEmail: jest.Mock };
  let userRoleService: { getUserRoles: jest.Mock };
  let jwtService: { signAsync: jest.Mock };

  const auth = {
    _id: 'auth-1',
    email: 'ali@example.com',
    password: 'hashlenmis-sifre',
    userId: 'user-1',
  };

  beforeEach(async () => {
    authRepository = {
      findOne: jest.fn(),
      create: jest.fn(),
      findOneAndUpdate: jest.fn(),
      find: jest.fn(),
      findById: jest.fn(),
      findOneAndDelete: jest.fn(),
    };
    userService = { findByEmail: jest.fn() };
    userRoleService = { getUserRoles: jest.fn() };
    jwtService = { signAsync: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: AuthRepository, useValue: authRepository },
        { provide: UserService, useValue: userService },
        { provide: UserRoleService, useValue: userRoleService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  afterEach(() => jest.restoreAllMocks());

  describe('validateUser', () => {
    it('e-posta ve şifre doğruysa kullanıcının rolleriyle JWT üretir', async () => {
      const roles = [{ userId: 'user-1', role: Role.USER }];
      authRepository.findOne.mockResolvedValue(auth);
      jest.spyOn(PasswordValidator, 'validatePassword').mockResolvedValue(true);
      userService.findByEmail.mockResolvedValue({ _id: 'user-1' });
      userRoleService.getUserRoles.mockResolvedValue({ payload: roles });
      jwtService.signAsync.mockResolvedValue('jwt-token');

      const result = await service.validateUser('ali@example.com', 'Gizli123!');

      expect(authRepository.findOne).toHaveBeenCalledWith({
        email: 'ali@example.com',
      });
      expect(PasswordValidator.validatePassword).toHaveBeenCalledWith(
        'Gizli123!',
        auth.password,
      );
      expect(userRoleService.getUserRoles).toHaveBeenCalledWith('user-1');
      expect(jwtService.signAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'ali@example.com',
          userId: 'user-1',
          userRoles: roles,
        }),
      );
      expect(result).toEqual({
        resultCode: ResponseCodes.AUTHORIZATION_SUCCESSFUL,
        message: expect.any(String),
        payload: 'jwt-token',
      });
    });

    it('şifre yanlışsa token üretmez', async () => {
      authRepository.findOne.mockResolvedValue(auth);
      jest
        .spyOn(PasswordValidator, 'validatePassword')
        .mockResolvedValue(false);

      const result = await service.validateUser('ali@example.com', 'yanlis');

      expect(jwtService.signAsync).not.toHaveBeenCalled();
      expect(result).toBeNull();
    });

    it('giriş kaydı var ama kullanıcı bulunamazsa token üretmez ve yetkisiz hatası verir', async () => {
      authRepository.findOne.mockResolvedValue(auth);
      jest.spyOn(PasswordValidator, 'validatePassword').mockResolvedValue(true);
      userService.findByEmail.mockResolvedValue(null);

      const result = await service.validateUser('ali@example.com', 'Gizli123!');

      expect(jwtService.signAsync).not.toHaveBeenCalled();
      expect(result).toBeInstanceOf(CustomException);
      expect((result as unknown as CustomException).resultCode).toBe(
        ErrorCodes.UNAUTHORIZED_ACCESS,
      );
    });

    it('e-posta kayıtlı değilse token üretmez', async () => {
      authRepository.findOne.mockResolvedValue(null);

      await service.validateUser('yok@example.com', 'Gizli123!');

      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });
  });

  describe('register', () => {
    it("şifreyi hash'leyerek kaydeder", async () => {
      jest
        .spyOn(HashPassword, 'hashPassword')
        .mockResolvedValue('hashlenmis-sifre');
      authRepository.create.mockResolvedValue(auth);

      const result = await service.register({
        email: 'ali@example.com',
        password: 'Gizli123!',
        userId: 'user-1',
      });

      expect(HashPassword.hashPassword).toHaveBeenCalledWith('Gizli123!');
      expect(authRepository.create).toHaveBeenCalledWith({
        email: 'ali@example.com',
        password: 'hashlenmis-sifre',
        userId: 'user-1',
      });
      expect(result.resultCode).toBe(ResponseCodes.USER_CREATED);
      expect(result.payload).toBe(auth);
    });

    it('kayıt başarısız olursa AUTH_NOT_CREATED hatası fırlatır', async () => {
      jest.spyOn(HashPassword, 'hashPassword').mockResolvedValue('hash');
      authRepository.create.mockRejectedValue(new Error('duplicate key'));

      await expect(
        service.register({
          email: 'ali@example.com',
          password: 'Gizli123!',
          userId: 'user-1',
        }),
      ).rejects.toMatchObject({ resultCode: ErrorCodes.AUTH_NOT_CREATED });
    });
  });

  describe('updateAuth', () => {
    it("yeni şifreyi hash'leyerek günceller", async () => {
      jest.spyOn(HashPassword, 'hashPassword').mockResolvedValue('yeni-hash');
      authRepository.findOneAndUpdate.mockResolvedValue(auth);

      const result = await service.updateAuth('auth-1', {
        email: 'ali@example.com',
        password: 'YeniSifre1!',
        userId: 'user-1',
      });

      expect(authRepository.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: 'auth-1' },
        { email: 'ali@example.com', password: 'yeni-hash' },
      );
      expect(result.resultCode).toBe(ResponseCodes.AUTH_UPDATED);
    });

    it('kayıt yoksa AUTH_NOT_FOUND hatası fırlatır', async () => {
      jest.spyOn(HashPassword, 'hashPassword').mockResolvedValue('yeni-hash');
      authRepository.findOneAndUpdate.mockResolvedValue(null);

      await expect(
        service.updateAuth('yok', {
          email: 'a@b.com',
          password: 'x',
          userId: 'user-1',
        }),
      ).rejects.toMatchObject({ resultCode: ErrorCodes.AUTH_NOT_FOUND });
    });
  });

  describe('getAuth / deleteAuth', () => {
    it('getAuth kaydı döndürür', async () => {
      authRepository.findById.mockResolvedValue(auth);

      const result = await service.getAuth('auth-1');

      expect(result.resultCode).toBe(ResponseCodes.AUTH_FOUND);
      expect(result.payload).toBe(auth);
    });

    it('getAuth kayıt yoksa AUTH_NOT_FOUND fırlatır', async () => {
      authRepository.findById.mockResolvedValue(null);

      await expect(service.getAuth('yok')).rejects.toMatchObject({
        resultCode: ErrorCodes.AUTH_NOT_FOUND,
      });
    });

    it('deleteAuth kayıt yoksa AUTH_NOT_FOUND fırlatır', async () => {
      authRepository.findOneAndDelete.mockResolvedValue(null);

      await expect(service.deleteAuth('yok')).rejects.toMatchObject({
        resultCode: ErrorCodes.AUTH_NOT_FOUND,
      });
    });
  });
});
