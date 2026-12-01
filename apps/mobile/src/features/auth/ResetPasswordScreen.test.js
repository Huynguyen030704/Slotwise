import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderThemed } from '../../test/render';
import { ResetPasswordScreen } from './ResetPasswordScreen';

const mockAuth = {
  loading: false,
  session: /** @type {any} */ ({ user: { id: 'u1' } }),
  updatePassword: jest.fn(),
  exchangeRecoveryCode: jest.fn(),
};
jest.mock('../../data/AuthProvider', () => ({ useAuth: () => mockAuth }));

const router = jest.requireMock('expo-router').useRouter();

beforeEach(() => {
  mockAuth.loading = false;
  mockAuth.session = { user: { id: 'u1' } };
  mockAuth.updatePassword.mockReset().mockResolvedValue(null);
  router.replace.mockClear();
});

const fill = async (first, second) => {
  await fireEvent.changeText(screen.getByLabelText('Mật khẩu mới'), first);
  await fireEvent.changeText(screen.getByLabelText('Nhập lại mật khẩu mới'), second);
};
const submit = () => screen.getByRole('button', { name: 'Lưu mật khẩu mới' });

describe('ResetPasswordScreen', () => {
  it('waits while the session is still being read', async () => {
    mockAuth.loading = true;
    await renderThemed(<ResetPasswordScreen />);
    expect(screen.getByLabelText('loading')).toBeTruthy();
    expect(screen.queryByLabelText('Mật khẩu mới')).toBeNull();
  });

  it('says the link cannot be used when there is no session, and goes back', async () => {
    mockAuth.session = null;
    await renderThemed(<ResetPasswordScreen />);
    expect(screen.getByText('Liên kết không dùng được')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Về màn đăng nhập' }));
    expect(router.replace).toHaveBeenCalledWith('/');
  });

  it('asks for a long enough password and for the same one twice before calling the server', async () => {
    await renderThemed(<ResetPasswordScreen />);
    await fill('123', '123');
    await fireEvent.press(submit());
    expect(screen.getByText(/Mật khẩu cần ít nhất 6 ký tự/)).toBeTruthy();

    await fill('matkhau1', 'matkhau2');
    await fireEvent.press(submit());
    expect(screen.getByText('Hai mật khẩu chưa giống nhau.')).toBeTruthy();
    expect(mockAuth.updatePassword).not.toHaveBeenCalled();
  });

  it('saves the new password and offers to open the app', async () => {
    await renderThemed(<ResetPasswordScreen />);
    await fill('matkhaumoi1', 'matkhaumoi1');
    await fireEvent.press(submit());
    await waitFor(() => expect(mockAuth.updatePassword).toHaveBeenCalledWith('matkhaumoi1'));
    await waitFor(() => expect(screen.getByText(/Đã đổi mật khẩu/)).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Vào ứng dụng' }));
    expect(router.replace).toHaveBeenCalledWith('/');
  });

  it('explains a server error in plain words and keeps the form', async () => {
    mockAuth.updatePassword.mockResolvedValue(
      'New password should be different from the old password.',
    );
    await renderThemed(<ResetPasswordScreen />);
    await fill('matkhaucu1', 'matkhaucu1');
    await fireEvent.press(submit());
    await waitFor(() =>
      expect(screen.getByText('Mật khẩu mới phải khác mật khẩu cũ.')).toBeTruthy(),
    );
    expect(screen.getByLabelText('Mật khẩu mới')).toBeTruthy();
  });
});
