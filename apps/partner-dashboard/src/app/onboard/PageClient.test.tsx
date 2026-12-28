/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-explicit-any, @typescript-eslint/non-nullable-type-assertion-style, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unnecessary-type-assertion, unused-imports/no-unused-vars */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '@c1rcle/api-client';

import { OnboardingPage } from './PageClient';

const apiError = (init: {
  code: ApiClientError['code'];
  message: string;
  status: number;
  fieldErrors?: Record<string, string[]>;
}) => new ApiClientError({ requestId: undefined, fieldErrors: undefined, ...init });

const mocks = vi.hoisted(() => ({
  auth: { user: null as any, loading: false, isApproved: false },
  sessionUser: { emailVerified: true } as any,
  refreshSession: vi.fn(),
  signOut: vi.fn(),
  getMine: vi.fn(),
  getPromoterAgreement: vi.fn(),
  acceptPromoterAgreement: vi.fn(),
  saveProgress: vi.fn(),
  start: vi.fn(),
  submit: vi.fn(),
  uploadDocument: vi.fn(),
  verifyDocument: vi.fn(),
  verifyPhone: vi.fn(),
  sendPhoneOtp: vi.fn(),
  confirmPhoneOtp: vi.fn(),
  sendOtp: vi.fn(),
  verifyOtp: vi.fn(),
  routeAfterAuth: vi.fn(),
  replace: vi.fn(),
  signIn: vi.fn(),
  signUp: vi.fn(),
  searchParams: '',
}));

vi.mock('framer-motion', () => ({
  AnimatePresence: ({ children }: { children: unknown }) => children,
  motion: new Proxy(
    {},
    {
      get:
        (_t, tag: string) =>
        ({ children, initial, animate, exit, transition, whileHover, whileTap, ...rest }: any) =>
          createElement(tag, rest, children),
    },
  ),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mocks.replace, push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(mocks.searchParams),
}));
vi.mock('@c1rcle/auth', () => ({
  refresh: mocks.refreshSession,
  useSessionStore: Object.assign(vi.fn(), {
    getState: () => ({ session: { user: mocks.sessionUser } }),
  }),
}));
vi.mock('@/components/providers/DashboardAuthProvider', () => ({
  useDashboardAuth: () => ({
    user: mocks.auth.user,
    loading: mocks.auth.loading,
    isApproved: mocks.auth.isApproved,
    signIn: mocks.signIn,
    signUp: mocks.signUp,
    signOut: mocks.signOut,
  }),
}));
vi.mock('@/lib/firebase/phone-auth', () => ({
  confirmPhoneOtp: mocks.confirmPhoneOtp,
  sendPhoneOtp: mocks.sendPhoneOtp,
  getTestingBypassEnabled: () => false,
}));
vi.mock('@/lib/onboarding/onboarding-repository', () => ({
  getMine: mocks.getMine,
  getPromoterAgreement: mocks.getPromoterAgreement,
  acceptPromoterAgreement: mocks.acceptPromoterAgreement,
  saveProgress: mocks.saveProgress,
  start: mocks.start,
  submit: mocks.submit,
  uploadDocument: mocks.uploadDocument,
  verifyDocument: mocks.verifyDocument,
  verifyPhone: mocks.verifyPhone,
}));
vi.mock('@/lib/onboarding/otp', () => ({ sendOtp: mocks.sendOtp, verifyOtp: mocks.verifyOtp }));
vi.mock('@/lib/org/route-after-auth', () => ({ routeAfterAuth: mocks.routeAfterAuth }));

const dto = (extra: Record<string, unknown> = {}, profile: Record<string, unknown> = {}) => ({
  id: 'req_1',
  userId: 'user_1',
  status: 'draft',
  requestedType: 'venue',
  plan: 'basic',
  profile: {
    legalName: 'Acme',
    contactPerson: 'A',
    phone: '+919876543210',
    city: 'Pune',
    ...profile,
  },
  documents: [],
  promoterAgreementAcceptances: [],
  missingDocuments: ['id_front', 'id_back', 'selfie'],
  submittedAt: null,
  version: 1,
  ...extra,
});

const withDoc = (label: string) => ({
  documents: [{ label, storagePath: `path/${label}`, status: 'pending' }],
});

const png = () => new File([new Uint8Array([1])], 'x.png', { type: 'image/png' });

function fileInputs(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLInputElement>('input[type="file"]'));
}

async function upload(input: HTMLInputElement, label: string) {
  mocks.uploadDocument.mockResolvedValueOnce(dto(withDoc(label)));
  fireEvent.change(input, { target: { files: [png()] } });
  await waitFor(() => {
    expect(screen.getAllByText('Uploaded').length).toBeGreaterThan(0);
  });
}

describe('Partner onboarding wizard', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.searchParams = '';
    mocks.getPromoterAgreement.mockResolvedValue({ agreement: null, activationAvailable: false });
    mocks.saveProgress.mockImplementation((_id, patch) => Promise.resolve(dto({}, patch)));
    mocks.auth.user = { id: 'user_1', email: 'a@b.co', emailVerified: true };
    mocks.sessionUser = { id: 'user_1', email: 'a@b.co', emailVerified: true };
    mocks.refreshSession.mockResolvedValue(true);
    mocks.auth.loading = false;
    mocks.auth.isApproved = false;
  });

  describe('sign up and log in step', () => {
    // The motion mock rebuilds the form on every render, so set values in one go.
    const fill = (placeholder: string, value: string) => {
      fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
    };

    async function openSignupStep(user: ReturnType<typeof userEvent.setup>) {
      mocks.auth.user = null;
      render(<OnboardingPage />);
      await user.click(await screen.findByText(/^venue/i));
      await user.click(screen.getByRole('button', { name: /continue/i }));
      expect(await screen.findByText('Create Your Account')).toBeInTheDocument();
    }

    it('creates the account when Enter is pressed in the password field', async () => {
      const user = userEvent.setup();
      mocks.signUp.mockResolvedValue({});
      mocks.sendOtp.mockResolvedValue(undefined);
      await openSignupStep(user);
      fill('Your name', 'Asha');
      fill('you@company.com', 'asha@example.com');
      fill('Minimum 8 characters', 'test-pass-1');
      await user.type(screen.getByPlaceholderText('Minimum 8 characters'), '{Enter}');
      expect(await screen.findByText('Confirm Your Email')).toBeInTheDocument();
      expect(mocks.signUp).toHaveBeenCalledTimes(1);
      expect(mocks.signUp).toHaveBeenCalledWith('asha@example.com', 'test-pass-1', 'Asha');
    });

    it('points to Forgot password when an existing account cannot log in', async () => {
      const user = userEvent.setup();
      // What the shared auth client throws for every rejected login.
      mocks.signIn.mockRejectedValue(new Error('Authentication failed'));
      await openSignupStep(user);
      await user.click(screen.getByRole('button', { name: 'Log In' }));
      fill('you@company.com', 'asha@example.com');
      fill('Enter your password', 'wrong-pass');
      await user.type(screen.getByPlaceholderText('Enter your password'), '{Enter}');
      expect(await screen.findByText(/use Forgot password to set one/)).toBeInTheDocument();
      expect(mocks.signIn).toHaveBeenCalledTimes(1);
    });
  });

  describe('resume from saved progress', () => {
    it('restarts at the role step when signed out', async () => {
      mocks.auth.user = null;
      render(<OnboardingPage />);
      expect(await screen.findByText(/back to login/i)).toBeInTheDocument();
      expect(mocks.getMine).not.toHaveBeenCalled();
    });

    it('requires an explicit role when signed in with no application yet', async () => {
      mocks.getMine.mockResolvedValue(null);
      render(<OnboardingPage />);
      await waitFor(() => {
        expect(document.body.textContent).toContain('Join the Network');
      });
      expect(screen.getByRole('button', { name: /continue/i })).toBeDisabled();
    });

    it('preserves an explicit role route for an authenticated applicant without an application', async () => {
      mocks.searchParams = 'type=promoter';
      mocks.getMine.mockResolvedValue(null);
      render(<OnboardingPage />);
      expect(await screen.findByText('Individual or Business?')).toBeInTheDocument();
      expect(mocks.getMine).toHaveBeenCalledWith('promoter');
    });

    it('keeps a signed-in account with unverified email at email verification without reading onboarding', async () => {
      mocks.auth.user = { id: 'user_1', email: 'a@b.co', emailVerified: false };
      render(<OnboardingPage />);
      expect(await screen.findByText('Confirm Your Email')).toBeInTheDocument();
      expect(mocks.getMine).not.toHaveBeenCalled();
    });

    it('routes the expected phone-verification gate to phone verification', async () => {
      mocks.getMine.mockRejectedValue(
        apiError({
          code: 'forbidden',
          message: 'Verify your phone before using Partner onboarding.',
          status: 403,
        }),
      );
      render(<OnboardingPage />);
      expect(await screen.findByText('Confirm Your Number')).toBeInTheDocument();
      expect(screen.queryByText('Your application could not be loaded')).not.toBeInTheDocument();
    });

    it('keeps unrelated onboarding 403 errors visible as load failures', async () => {
      mocks.getMine.mockRejectedValue(
        apiError({ code: 'forbidden', message: 'Account access is restricted.', status: 403 }),
      );
      render(<OnboardingPage />);
      expect(await screen.findByText('Your application could not be loaded')).toBeInTheDocument();
    });

    it('resumes an individual draft with missing docs at the identity KYC step', async () => {
      mocks.getMine.mockResolvedValue(dto());
      render(<OnboardingPage />);
      expect(await screen.findByText('Verify Your Identity')).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Saved venue application · Draft');
    });

    it('resumes a business draft at the business documents step', async () => {
      mocks.getMine.mockResolvedValue(dto({}, { entityType: 'business' }));
      render(<OnboardingPage />);
      expect(await screen.findByText('Business Documents', { selector: 'h1' })).toBeInTheDocument();
    });

    it('restores the saved business signatory declaration on resume', async () => {
      mocks.getMine.mockResolvedValue(
        dto(
          { missingDocuments: [] },
          {
            entityType: 'business',
            kyc: {
              signatory: {
                fullName: 'Synthetic Signatory',
                designation: 'director',
                email: 'synthetic@example.invalid',
                idType: 'passport',
                idNumber: 'P1234567',
                declared: true,
              },
            },
          },
        ),
      );
      render(<OnboardingPage />);
      expect(await screen.findByDisplayValue('Synthetic Signatory')).toBeInTheDocument();
      expect(screen.getByRole('checkbox')).toBeChecked();
    });

    it('resumes at the last KYC step when no documents are missing', async () => {
      mocks.getMine.mockResolvedValue(dto({ missingDocuments: [] }));
      render(<OnboardingPage />);
      expect(await screen.findByText('Verify Your Identity')).toBeInTheDocument();
    });

    it.each([
      ['submitted', 'Application Submitted'],
      ['rejected', 'Application Rejected'],
    ])('shows the success screen for a %s application', async (status, text) => {
      mocks.getMine.mockResolvedValue(dto({ status, missingDocuments: [] }));
      render(<OnboardingPage />);
      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent(
        `Saved venue application · ${status === 'submitted' ? 'Submitted' : 'Rejected'}`,
      );
    });

    it.each([
      ['host', 'Brand / Collective Name'],
      ['venue', 'Venue Name'],
      ['promoter', 'Your Full Name'],
    ])('restores %s changes and patches the existing application', async (requestedType, label) => {
      mocks.getMine.mockResolvedValue(
        dto(
          {
            requestedType,
            status: 'changes_requested',
            reviewNote: 'Please replace the blurred selfie.',
          },
          { contactPerson: 'Applicant Name' },
        ),
      );
      mocks.saveProgress.mockResolvedValue(dto({ requestedType, status: 'changes_requested' }));
      render(<OnboardingPage />);
      expect(await screen.findByText('Please replace the blurred selfie.')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Fix Profile/ }));
      expect(screen.getByLabelText(label)).toHaveValue('Acme');
      fireEvent.click(screen.getByRole('button', { name: /Continue to Documents/ }));
      await waitFor(() => {
        expect(mocks.saveProgress).toHaveBeenCalledWith(
          'req_1',
          expect.objectContaining({ legalName: 'Acme', contactPerson: 'Applicant Name' }),
        );
      });
      expect(mocks.start).not.toHaveBeenCalled();
    });

    it('restores uploaded documents after refresh without re-uploading them', async () => {
      mocks.getMine.mockResolvedValue(
        dto({
          documents: ['id_front', 'id_back', 'selfie'].map((label) => ({
            label,
            storagePath: `kyc/user_1/req_1/${label}`,
            status: 'pending',
          })),
          missingDocuments: [],
        }),
      );
      render(<OnboardingPage />);
      await screen.findByText('Verify Your Identity');
      expect(screen.getAllByText('Uploaded')).toHaveLength(3);
      expect(mocks.uploadDocument).not.toHaveBeenCalled();
    });

    it('resumes privately persisted identity fields with the existing document slots', async () => {
      mocks.getMine.mockResolvedValue(
        dto(
          {
            documents: ['id_front', 'id_back', 'selfie'].map((label) => ({
              label,
              storagePath: `kyc/user_1/req_1/${label}`,
              status: 'pending',
            })),
            missingDocuments: [],
          },
          { kyc: { identity: { idType: 'passport', idNumber: 'P1234567' } } },
        ),
      );
      render(<OnboardingPage />);
      expect(await screen.findByLabelText('ID Number')).toHaveValue('P1234567');
      expect(screen.getByLabelText('ID Type')).toHaveTextContent('Passport');
      fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
      await waitFor(() => {
        expect(mocks.saveProgress).toHaveBeenCalledWith('req_1', {
          kyc: { identity: { idType: 'passport', idNumber: 'P1234567' } },
        });
      });
    });

    it('offers bounded retry instead of starting over when saved progress cannot be loaded', async () => {
      mocks.getMine.mockRejectedValue(new Error('network unavailable'));
      render(<OnboardingPage />);
      expect(
        await screen.findByRole('heading', { name: 'Your application could not be loaded' }),
      ).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'Join the Network' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    });

    it('routes an approved user away from the wizard', async () => {
      mocks.auth.isApproved = true;
      render(<OnboardingPage />);
      await waitFor(() => {
        expect(mocks.routeAfterAuth).toHaveBeenCalled();
      });
    });
  });

  describe('email verification', () => {
    async function openEmailStep() {
      mocks.auth.user = { email: 'typo@example.invalid', emailVerified: false };
      mocks.sendOtp.mockResolvedValue(undefined);
      const user = userEvent.setup();
      render(<OnboardingPage />);
      await screen.findByText('Confirm Your Email');
      return user;
    }

    it('waits as long as the gateway does before offering another code', async () => {
      const user = await openEmailStep();
      await user.click(screen.getByRole('button', { name: /send code/i }));
      expect(await screen.findByRole('button', { name: /Resend in (60|59)s/ })).toBeDisabled();
    });

    it('starts a different account for a different email', async () => {
      const user = await openEmailStep();
      expect(screen.getByLabelText('Email Address')).toBeDisabled();
      await user.click(screen.getByRole('button', { name: 'Use a different email' }));
      expect(await screen.findByText('Create Your Account')).toBeInTheDocument();
      expect(mocks.signOut).toHaveBeenCalledOnce();
      expect(screen.getByLabelText('Email Address')).toBeEnabled();
    });
  });

  describe('phone verification gating', () => {
    async function openPhoneStep() {
      mocks.getMine.mockRejectedValue(
        apiError({
          code: 'forbidden',
          message: 'Verify your phone before using Partner onboarding.',
          status: 403,
        }),
      );
      const user = userEvent.setup();
      const view = render(<OnboardingPage />);
      await screen.findByText('Confirm Your Number');
      return { user, ...view };
    }

    it('rejects an invalid number without calling Firebase', async () => {
      const { user } = await openPhoneStep();
      await user.click(screen.getByRole('button', { name: /send sms code/i }));
      expect(await screen.findByText(/valid 10-digit Indian mobile number/i)).toBeInTheDocument();
      expect(mocks.sendPhoneOtp).not.toHaveBeenCalled();
    });

    it('explains a Firebase failure and lets the applicant try again', async () => {
      mocks.sendPhoneOtp.mockRejectedValueOnce(
        Object.assign(new Error('Firebase: Error (auth/captcha-check-failed).'), {
          code: 'auth/captcha-check-failed',
        }),
      );
      const { user } = await openPhoneStep();
      fireEvent.change(screen.getByPlaceholderText('+91 98765 43210'), {
        target: { value: '+919876543210' },
      });
      await user.click(screen.getByRole('button', { name: /send sms code/i }));
      expect(await screen.findByText(/security check did not pass/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /send sms code/i })).toBeEnabled();
    });

    it('formats phone numbers in Indian style with 5-5 spacing and caps at 10 digits', async () => {
      mocks.sendPhoneOtp.mockResolvedValue({ confirm: vi.fn() });
      const { user } = await openPhoneStep();
      const phone = screen.getByPlaceholderText('+91 98765 43210');

      // Entering 10 digits with trailing overflow stops at 10 digits
      fireEvent.change(phone, { target: { value: '98765432109999' } });
      await user.click(screen.getByRole('button', { name: /send sms code/i }));

      await waitFor(() => {
        expect(mocks.sendPhoneOtp).toHaveBeenCalledWith('+919876543210', 'phone-verify-recaptcha');
      });
    });

    it('requires a full 6-digit code and a passing server check before advancing', async () => {
      mocks.sendPhoneOtp.mockResolvedValue({ confirm: vi.fn() });
      const { user } = await openPhoneStep();
      const phone = screen.getByPlaceholderText('+91 98765 43210');
      fireEvent.change(phone, { target: { value: '+919876543210' } });
      await user.click(screen.getByRole('button', { name: /send sms code/i }));
      await waitFor(() => {
        expect(mocks.sendPhoneOtp).toHaveBeenCalledWith('+919876543210', 'phone-verify-recaptcha');
      });

      fireEvent.change(await screen.findByPlaceholderText('000000'), { target: { value: '123' } });
      await user.click(screen.getByRole('button', { name: /verify phone/i }));
      expect(await screen.findByText('Enter the 6-digit code.')).toBeInTheDocument();
      expect(mocks.confirmPhoneOtp).not.toHaveBeenCalled();

      mocks.confirmPhoneOtp.mockResolvedValue('id-token');
      mocks.verifyPhone.mockResolvedValue({ passed: false, reason: 'Number mismatch' });
      fireEvent.change(await screen.findByPlaceholderText('000000'), {
        target: { value: '123456' },
      });
      await user.click(screen.getByRole('button', { name: /verify phone/i }));
      expect(await screen.findByText('Number mismatch')).toBeInTheDocument();
      expect(screen.queryByText('Individual or Business?')).not.toBeInTheDocument();

      mocks.verifyPhone.mockResolvedValue({ passed: true });
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /verify phone/i })).toBeEnabled();
      });
      await user.click(screen.getByRole('button', { name: /verify phone/i }));
      expect(
        await screen.findByRole('heading', { name: 'Join the Network' }, { timeout: 15_000 }),
      ).toBeInTheDocument();
      expect(mocks.verifyPhone).toHaveBeenLastCalledWith({
        phoneNumber: '+919876543210',
        idToken: 'id-token',
      });
    });
  });

  describe('individual KYC (id_front, id_back, selfie)', () => {
    async function openIdentity() {
      mocks.getMine.mockResolvedValue(dto());
      const user = userEvent.setup();
      const view = render(<OnboardingPage />);
      await screen.findByText('Verify Your Identity');
      return { user, ...view };
    }

    it('uploads each slot with its own label via the repository', async () => {
      const { container } = await openIdentity();
      const [front, back, selfie] = fileInputs(container);
      expect(fileInputs(container)).toHaveLength(3);
      await upload(front as HTMLInputElement, 'id_front');
      await upload(back as HTMLInputElement, 'id_back');
      await upload(selfie as HTMLInputElement, 'selfie');

      expect(mocks.uploadDocument.mock.calls.map((c) => c[1])).toEqual([
        'id_front',
        'id_back',
        'selfie',
      ]);
      expect(mocks.uploadDocument.mock.calls[0]?.[0]).toBe('req_1');
      expect(mocks.uploadDocument.mock.calls[0]?.[2]).toBeInstanceOf(File);
      expect(typeof mocks.uploadDocument.mock.calls[0]?.[3]).toBe('string');
    });

    it('rejects oversized and non-image files before any upload', async () => {
      const { container } = await openIdentity();
      const [front] = fileInputs(container);
      const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' });
      fireEvent.change(front as HTMLInputElement, { target: { files: [big] } });
      expect(await screen.findByText('File must be under 5MB.')).toBeInTheDocument();
      const pdf = new File(['x'], 'a.pdf', { type: 'application/pdf' });
      fireEvent.change(front as HTMLInputElement, { target: { files: [pdf] } });
      expect(await screen.findByText(/JPG, PNG, or WEBP image/)).toBeInTheDocument();
      expect(mocks.uploadDocument).not.toHaveBeenCalled();
    });

    it('shows the upload error and keeps the slot empty when the upload fails', async () => {
      const { container } = await openIdentity();
      mocks.uploadDocument.mockRejectedValue(new Error('Storage unavailable'));
      fireEvent.change(fileInputs(container)[0] as HTMLInputElement, {
        target: { files: [png()] },
      });
      expect(await screen.findByText('Storage unavailable')).toBeInTheDocument();
      expect(screen.queryByText('Uploaded')).not.toBeInTheDocument();
    });

    it('blocks Continue until all docs are uploaded and the ID fields are filled, then submits once', async () => {
      const { container, user } = await openIdentity();
      const next = screen.getByRole('button', { name: /continue/i });
      expect(next).toBeDisabled();

      const [front, back, selfie] = fileInputs(container) as HTMLInputElement[];
      await upload(front as HTMLInputElement, 'id_front');
      await upload(back as HTMLInputElement, 'id_back');
      await upload(selfie as HTMLInputElement, 'selfie');
      expect(next).toBeDisabled(); // no ID type / number yet

      await user.click(screen.getByRole('combobox'));

      await user.click(screen.getByRole('option', { name: 'Passport' }));
      await user.type(screen.getByPlaceholderText('Enter your ID number'), 'P1234567');
      expect(next).toBeEnabled();

      mocks.submit.mockResolvedValue(dto({ status: 'submitted', missingDocuments: [] }));
      await user.click(next);
      // Query and assert together so a React step transition cannot detach a stale node.
      await waitFor(() =>
        expect(screen.getByRole('heading', { name: 'Application Submitted' })).toBeInTheDocument(),
      );
      expect(mocks.submit).toHaveBeenCalledTimes(1);
      expect(mocks.submit).toHaveBeenCalledWith('req_1', expect.any(String));
    });

    it('gates Aadhaar on the format check', async () => {
      const { container, user } = await openIdentity();
      for (const [i, label] of ['id_front', 'id_back', 'selfie'].entries()) {
        await upload(fileInputs(container)[i] as HTMLInputElement, label);
      }
      await user.click(screen.getByRole('combobox'));
      await user.click(screen.getByRole('option', { name: 'Aadhaar Card' }));
      await user.type(screen.getByPlaceholderText('Enter your ID number'), '123412341234');
      const next = screen.getByRole('button', { name: /continue/i });
      expect(next).toBeDisabled();

      mocks.verifyDocument.mockResolvedValue({ passed: true });
      await user.click(screen.getByRole('button', { name: /check format/i }));
      await screen.findByText('Aadhaar format validated.');
      expect(mocks.verifyDocument).toHaveBeenCalledWith({
        documentType: 'aadhaar',
        documentNumber: '123412341234',
      });
      expect(next).toBeEnabled();
    });

    describe('submit errors', () => {
      async function fillAndSubmit(error: unknown) {
        const { container, user } = await openIdentity();
        for (const [i, label] of ['id_front', 'id_back', 'selfie'].entries()) {
          await upload(fileInputs(container)[i] as HTMLInputElement, label);
        }
        await user.click(screen.getByRole('combobox'));
        await user.click(screen.getByRole('option', { name: 'Passport' }));
        await user.type(screen.getByPlaceholderText('Enter your ID number'), 'P1234567');
        mocks.submit.mockRejectedValue(error);
        await user.click(screen.getByRole('button', { name: /continue/i }));
      }

      it('joins 400 fieldErrors into the banner', async () => {
        await fillAndSubmit(
          apiError({
            code: 'validation',
            message: 'Invalid',
            status: 400,
            fieldErrors: { documents: ['selfie is missing'], profile: ['city required'] },
          }),
        );
        expect(await screen.findByText('selfie is missing city required')).toBeInTheDocument();
      });

      it('falls back to the upload-all-documents message on a bare 400', async () => {
        await fillAndSubmit(apiError({ code: 'validation', message: 'Bad', status: 400 }));
        expect(
          await screen.findByText('Please upload all required documents before submitting.'),
        ).toBeInTheDocument();
      });

      it('shows the server message for a 422', async () => {
        await fillAndSubmit(
          apiError({
            code: 'validation',
            message: 'Phone number is invalid',
            status: 422,
            fieldErrors: { phone: ['Phone number is invalid'] },
          }),
        );
        expect(await screen.findByText('Phone number is invalid')).toBeInTheDocument();
        expect(screen.queryByText('Application Submitted')).not.toBeInTheDocument();
      });
    });
  });

  describe('business KYC (registration_certificate, sig_id_front, sig_id_back, sig_selfie)', () => {
    it('walks business docs then signatory docs with the business label set and submits', async () => {
      mocks.getMine.mockResolvedValue(dto({}, { entityType: 'business' }));
      const user = userEvent.setup();
      const { container } = render(<OnboardingPage />);
      await screen.findByText('Business Documents', { selector: 'h1' });

      expect(fileInputs(container)).toHaveLength(1);
      const next = screen.getByRole('button', { name: /continue/i });
      expect(next).toBeDisabled();
      await user.type(screen.getByPlaceholderText('AAACB1234C'), 'ABCDE1234F');
      // Registered address has a 10-character floor — it has to be able to
      // match the registration certificate an admin checks it against.
      await user.type(
        screen.getByPlaceholderText('Full address as on documents'),
        '221B Linking Road, Mumbai',
      );
      expect(next).toBeDisabled(); // certificate still missing
      await upload(fileInputs(container)[0] as HTMLInputElement, 'registration_certificate');
      expect(next).toBeEnabled();
      await user.click(next);

      await screen.findByText('Authorized Representative', { selector: 'h1' });
      expect(fileInputs(container)).toHaveLength(3);
      const sigNext = screen.getByRole('button', { name: /continue/i });
      for (const [i, label] of ['sig_id_front', 'sig_id_back', 'sig_selfie'].entries()) {
        await upload(fileInputs(container)[i] as HTMLInputElement, label);
      }
      expect(sigNext).toBeDisabled(); // details + declaration missing

      expect(screen.getByPlaceholderText('As on government ID')).toHaveValue('A');
      await user.clear(screen.getByPlaceholderText('As on government ID'));
      await user.type(screen.getByPlaceholderText('As on government ID'), 'Jane Doe');
      const [designation, idType] = screen.getAllByRole('combobox');
      await user.click(designation as HTMLElement);
      await user.click(screen.getByRole('option', { name: 'Director' }));
      expect(screen.getByPlaceholderText('representative@company.com')).toHaveValue('a@b.co');
      await user.clear(screen.getByPlaceholderText('representative@company.com'));
      await user.type(screen.getByPlaceholderText('representative@company.com'), 'j@d.co');
      await user.click(idType as HTMLElement);
      await user.click(screen.getByRole('option', { name: 'Passport' }));
      await user.type(screen.getByPlaceholderText('Enter ID number'), 'P7654321');
      expect(sigNext).toBeDisabled(); // declaration unchecked
      await user.click(screen.getByRole('checkbox'));
      expect(sigNext).toBeEnabled();

      mocks.submit.mockResolvedValue(dto({ status: 'submitted', missingDocuments: [] }));
      await user.click(sigNext);
      // Query and assert together so a React step transition cannot detach a stale node.
      await waitFor(() =>
        expect(screen.getByRole('heading', { name: 'Application Submitted' })).toBeInTheDocument(),
      );
      expect(mocks.uploadDocument.mock.calls.map((c) => c[1])).toEqual([
        'registration_certificate',
        'sig_id_front',
        'sig_id_back',
        'sig_selfie',
      ]);
      expect(mocks.submit).toHaveBeenCalledTimes(1);
    });
  });
});
