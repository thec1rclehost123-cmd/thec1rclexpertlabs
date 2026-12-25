'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { bankAccountRequestSchema } from '@c1rcle/contracts';
import { BankIcon } from '@c1rcle/icons';

import { Button } from '@/components/partner-v3/Button';
import { Skeleton } from '@/components/partner-v3/States';
import { apiClient } from '@/lib/api/client';
import {
  addBankAccount,
  listBankAccounts,
  removeBankAccount,
  setDefaultBankAccount,
} from '@/lib/finance/api-finance-repository';

import styles from './finance.module.css';

import type { PartnerFinanceData } from '@/data/partner-data-source';
import type { BankAccountResponse } from '@c1rcle/contracts';

type BankFormField =
  | 'bankName'
  | 'accountHolder'
  | 'accountNumber'
  | 'confirmAccountNumber'
  | 'ifscCode';
type BankForm = Record<BankFormField, string>;
type BankFormErrors = Partial<Record<BankFormField, string>>;

const BANK_FORM_FIELDS: readonly BankFormField[] = [
  'bankName',
  'accountHolder',
  'accountNumber',
  'confirmAccountNumber',
  'ifscCode',
];

const EMPTY_BANK_FORM: BankForm = {
  bankName: '',
  accountHolder: '',
  accountNumber: '',
  confirmAccountNumber: '',
  ifscCode: '',
};

const BANK_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9 .&'()-]*$/;
const HOLDER_NAME_PATTERN = /^[A-Za-z][A-Za-z .'-]*$/;
const ACCOUNT_NUMBER_PATTERN = /^\d{9,18}$/;
const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;

/** Validates one field of the Indian bank account form. Returns an error message or null. */
export function validateBankField(field: BankFormField, form: BankForm): string | null {
  const value = form[field].trim();
  switch (field) {
    case 'bankName':
      if (!value) return 'Enter the bank name.';
      if (value.length < 2) return 'Bank name must be at least 2 characters.';
      if (value.length > 120) return 'Bank name must be 120 characters or fewer.';
      if (!BANK_NAME_PATTERN.test(value)) return 'Bank name contains invalid characters.';
      return null;
    case 'accountHolder':
      if (!value) return 'Enter the account holder name.';
      if (value.length < 2) return 'Account holder name must be at least 2 characters.';
      if (value.length > 120) return 'Account holder name must be 120 characters or fewer.';
      if (!HOLDER_NAME_PATTERN.test(value))
        return 'Use letters, spaces, dots, apostrophes or hyphens only.';
      return null;
    case 'accountNumber':
      if (!value) return 'Enter the account number.';
      if (!/^\d+$/.test(value)) return 'Account number can contain digits only.';
      if (!ACCOUNT_NUMBER_PATTERN.test(value)) return 'Account number must be 9 to 18 digits.';
      if (/^0+$/.test(value)) return 'Enter a valid account number.';
      return null;
    case 'confirmAccountNumber':
      if (!value) return 'Re-enter the account number.';
      if (value !== form.accountNumber.trim()) return 'Account numbers do not match.';
      return null;
    case 'ifscCode':
      if (!value) return 'Enter the IFSC code.';
      if (value.length !== 11) return 'IFSC code must be exactly 11 characters.';
      if (!IFSC_PATTERN.test(value.toUpperCase()))
        return 'Enter a valid IFSC code (e.g. HDFC0001234): 4 letters, 0, then 6 letters or digits.';
      return null;
  }
}

/** Returns `errors` with `field` set to `message`, or without `field` when `message` is null. */
function withFieldError(
  errors: BankFormErrors,
  field: BankFormField,
  message: string | null,
): BankFormErrors {
  if (message) return { ...errors, [field]: message };
  return Object.fromEntries(Object.entries(errors).filter(([key]) => key !== field));
}

export function validateBankForm(form: BankForm): BankFormErrors {
  const errors: BankFormErrors = {};
  for (const field of BANK_FORM_FIELDS) {
    const message = validateBankField(field, form);
    if (message) errors[field] = message;
  }
  return errors;
}

export function FinanceBankCards({ data }: { readonly data: PartnerFinanceData }) {
  const router = useRouter();
  const organizationId = data.payoutRequest?.organizationId ?? null;
  const [accounts, setAccounts] = useState<readonly BankAccountResponse[]>([]);
  const [loading, setLoading] = useState(Boolean(organizationId));
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState<BankForm>(EMPTY_BANK_FORM);
  const [fieldErrors, setFieldErrors] = useState<BankFormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<BankFormField, boolean>>>({});

  function resetBankForm() {
    setForm(EMPTY_BANK_FORM);
    setFieldErrors({});
    setTouched({});
  }

  function updateField(field: BankFormField, value: string) {
    const next = { ...form, [field]: value };
    setForm(next);
    // Re-validate live once the user has left the field (or after a submit attempt).
    setFieldErrors((current) => {
      let updated = current;
      const fieldsToCheck: BankFormField[] = [field];
      if (field === 'accountNumber' && touched.confirmAccountNumber) {
        fieldsToCheck.push('confirmAccountNumber');
      }
      for (const key of fieldsToCheck) {
        if (!touched[key] && !current[key]) continue;
        updated = withFieldError(updated, key, validateBankField(key, next));
      }
      return updated;
    });
  }

  function blurField(field: BankFormField) {
    setTouched((current) => ({ ...current, [field]: true }));
    const message = validateBankField(field, form);
    setFieldErrors((current) => withFieldError(current, field, message));
  }

  function fieldProps(field: BankFormField) {
    const message = fieldErrors[field];
    return {
      id: `bank-${field}`,
      name: field,
      value: form[field],
      'aria-invalid': message ? true : undefined,
      'aria-describedby': message ? `bank-${field}-error` : undefined,
      className: message ? styles['bankInputInvalid'] : undefined,
      onBlur: () => {
        blurField(field);
      },
    } as const;
  }

  function renderFieldError(field: BankFormField) {
    const message = fieldErrors[field];
    return message ? (
      <span id={`bank-${field}-error`} className={styles['bankFieldError']} role="alert">
        {message}
      </span>
    ) : null;
  }

  async function refreshAccounts() {
    if (!organizationId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setAccounts(await listBankAccounts(apiClient, organizationId));
    } catch {
      setError('Bank account details could not be loaded. Try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!organizationId) return;
    let active = true;
    void listBankAccounts(apiClient, organizationId)
      .then((items) => {
        if (active) setAccounts(items);
      })
      .catch(() => {
        if (active) setError('Bank account details could not be loaded. Try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [organizationId]);

  async function saveBankAccount(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const errors = validateBankForm(form);
    setFieldErrors(errors);
    setTouched({
      bankName: true,
      accountHolder: true,
      accountNumber: true,
      confirmAccountNumber: true,
      ifscCode: true,
    });
    const firstInvalid = BANK_FORM_FIELDS.find((field) => errors[field]);
    if (firstInvalid) {
      document.getElementById(`bank-${firstInvalid}`)?.focus();
      return;
    }
    const parsed = bankAccountRequestSchema.safeParse({
      bankName: form.bankName.trim(),
      accountHolder: form.accountHolder.trim(),
      accountNumber: form.accountNumber.trim(),
      ifscCode: form.ifscCode.trim().toUpperCase(),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the bank details and try again.');
      return;
    }
    if (!organizationId) return;
    setBusyId('add');
    try {
      const created = await addBankAccount(apiClient, organizationId, parsed.data);
      setNotice(`${created.bankName} account added. Verification is pending.`);
      resetBankForm();
      setAdding(false);
      await refreshAccounts();
      router.refresh();
    } catch {
      setError('Bank account could not be saved. Check your access and try again.');
    } finally {
      setBusyId(null);
    }
  }

  async function makeDefault(account: BankAccountResponse) {
    if (!organizationId) return;
    setBusyId(account.id);
    setError(null);
    setNotice(null);
    try {
      await setDefaultBankAccount(apiClient, organizationId, account.id);
      setNotice(`${account.bankName} is now the payout account.`);
      await refreshAccounts();
      router.refresh();
    } catch {
      setError('Default payout account could not be changed. Try again.');
    } finally {
      setBusyId(null);
    }
  }

  async function deleteAccount(account: BankAccountResponse) {
    if (!organizationId || account.isDefault) return;
    setBusyId(account.id);
    setError(null);
    setNotice(null);
    try {
      await removeBankAccount(apiClient, organizationId, account.id);
      setNotice(`${account.bankName} account removed.`);
      await refreshAccounts();
      router.refresh();
    } catch {
      setError('Bank account could not be removed. Try again.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className={styles['accountGrid']}>
      <section className={styles['accountPanel']} aria-labelledby="bank-account-title">
        <div className={styles['bankPanelHeader']}>
          <div>
            <h2 id="bank-account-title">Payout bank accounts</h2>
            <p>Indian bank accounts · account numbers stay masked.</p>
          </div>
          {organizationId ? (
            <Button
              variant="primary"
              onClick={() => {
                setAdding((value) => !value);
                resetBankForm();
                setError(null);
              }}
            >
              {adding ? 'Close' : 'Add bank account'}
            </Button>
          ) : null}
        </div>

        {error ? (
          <p className={styles['financeFormError']} role="alert">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className={styles['financeFormNotice']} role="status">
            {notice}
          </p>
        ) : null}
        {loading && accounts.length === 0 ? (
          <div
            className={styles['bankAccountList']}
            role="status"
            aria-label="Loading bank accounts…"
          >
            {[0, 1].map((index) => (
              <div className={styles['bankAccountRow']} key={index} aria-hidden="true">
                <div className={styles['bankAccountIdentity']}>
                  <Skeleton className="w-40" />
                  <Skeleton className="w-28" />
                </div>
                <Skeleton className="w-32" />
              </div>
            ))}
          </div>
        ) : null}
        {!loading && accounts.length === 0 ? (
          <div className={styles['bankEmptyState']}>
            <BankIcon size={20} aria-hidden="true" />
            <strong>No payout account added</strong>
            <span>Add an Indian bank account to receive eligible payouts.</span>
          </div>
        ) : null}
        {accounts.length > 0 ? (
          <ul className={styles['bankAccountList']}>
            {accounts.map((account) => (
              <li key={account.id} className={styles['bankAccountRow']}>
                <div className={styles['bankAccountIdentity']}>
                  <strong>{account.bankName}</strong>
                  <span>
                    {account.accountHolder} · {account.maskedAccountNumber}
                  </span>
                  <span>IFSC {account.ifscCode}</span>
                </div>
                <div className={styles['bankAccountActions']}>
                  <span
                    className={account.verified ? styles['bankVerified'] : styles['bankPending']}
                  >
                    {account.verified ? 'Verified' : 'Verification pending'}
                  </span>
                  {account.isDefault ? (
                    <span className={styles['bankDefault']}>Payout account</span>
                  ) : (
                    <Button
                      variant="secondary"
                      disabled={busyId !== null}
                      onClick={() => void makeDefault(account)}
                    >
                      {busyId === account.id ? 'Saving…' : 'Set as payout account'}
                    </Button>
                  )}
                  {!account.isDefault ? (
                    <Button
                      variant="secondary"
                      disabled={busyId !== null}
                      onClick={() => void deleteAccount(account)}
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        {adding ? (
          <form
            className={styles['bankAccountForm']}
            noValidate
            onSubmit={(event) => void saveBankAccount(event)}
          >
            <label htmlFor="bank-bankName">
              Bank name
              <input
                {...fieldProps('bankName')}
                autoComplete="organization"
                required
                maxLength={120}
                placeholder="e.g. HDFC Bank"
                onChange={(event) => {
                  updateField('bankName', event.target.value);
                }}
              />
              {renderFieldError('bankName')}
            </label>
            <label htmlFor="bank-accountHolder">
              Account holder name
              <input
                {...fieldProps('accountHolder')}
                autoComplete="name"
                required
                maxLength={120}
                placeholder="As printed on the passbook"
                onChange={(event) => {
                  updateField('accountHolder', event.target.value);
                }}
              />
              {renderFieldError('accountHolder')}
            </label>
            <label htmlFor="bank-accountNumber">
              Account number
              <input
                {...fieldProps('accountNumber')}
                autoComplete="off"
                inputMode="numeric"
                required
                maxLength={18}
                placeholder="9 to 18 digits"
                onChange={(event) => {
                  updateField('accountNumber', event.target.value.replace(/\D/g, ''));
                }}
              />
              {renderFieldError('accountNumber')}
            </label>
            <label htmlFor="bank-confirmAccountNumber">
              Confirm account number
              <input
                {...fieldProps('confirmAccountNumber')}
                autoComplete="off"
                inputMode="numeric"
                required
                maxLength={18}
                placeholder="Re-enter account number"
                onPaste={(event) => {
                  event.preventDefault();
                }}
                onChange={(event) => {
                  updateField('confirmAccountNumber', event.target.value.replace(/\D/g, ''));
                }}
              />
              {renderFieldError('confirmAccountNumber')}
            </label>
            <label htmlFor="bank-ifscCode">
              IFSC code
              <input
                {...fieldProps('ifscCode')}
                autoComplete="off"
                autoCapitalize="characters"
                required
                maxLength={11}
                placeholder="e.g. HDFC0001234"
                onChange={(event) => {
                  updateField(
                    'ifscCode',
                    event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                  );
                }}
              />
              {renderFieldError('ifscCode')}
            </label>
            <p className={styles['accountNote']}>
              Details are encrypted for payout processing. Only the masked account number is shown
              after saving.
            </p>
            <div className={styles['bankFormActions']}>
              <Button
                variant="secondary"
                type="button"
                disabled={busyId !== null}
                onClick={() => {
                  setAdding(false);
                  resetBankForm();
                  setError(null);
                }}
              >
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={busyId !== null}>
                {busyId === 'add' ? 'Saving…' : 'Save bank account'}
              </Button>
            </div>
          </form>
        ) : null}
      </section>

      <section className={styles['accountPanel']} aria-labelledby="payment-card-title">
        <h2 id="payment-card-title">Payment cards</h2>
        <p>Cards are for charges, not payouts.</p>
        <div className={styles['bankEmptyState']}>
          <BankIcon size={20} aria-hidden="true" />
          <strong>No saved card</strong>
          <span>
            Payments for platform services are completed through the secure payment checkout. C1RCLE
            does not store card numbers or CVV.
          </span>
        </div>
      </section>
    </div>
  );
}
