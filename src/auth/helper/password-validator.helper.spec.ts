import * as bcrypt from 'bcrypt';
import { PasswordValidator } from './password-validator.helper';
import { HashPassword } from './hash-password.helper';

describe('PasswordValidator', () => {
  it('doğru şifre hash ile eşleşince true döner', async () => {
    const hash = await bcrypt.hash('Gizli123!', 4);

    await expect(
      PasswordValidator.validatePassword('Gizli123!', hash),
    ).resolves.toBe(true);
  });

  it('yanlış şifrede false döner', async () => {
    const hash = await bcrypt.hash('Gizli123!', 4);

    await expect(
      PasswordValidator.validatePassword('yanlis-sifre', hash),
    ).resolves.toBe(false);
  });

  it('HashPassword ile üretilen hash doğrulanabilir ve düz metin değildir', async () => {
    const hash = await HashPassword.hashPassword('Gizli123!');

    expect(hash).not.toBe('Gizli123!');
    await expect(
      PasswordValidator.validatePassword('Gizli123!', hash),
    ).resolves.toBe(true);
  });
});
