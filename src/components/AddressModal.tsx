import { ArrowLeft, Check, MapPin, Plus, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { generateAddressId } from '../lib/ids';
import { formatPhone } from '../lib/format';
import {
  EMPTY_ADDRESS_FORM,
  firstAddressErrorField,
  sanitizePhoneInput,
  sanitizePincodeInput,
  validateAddress,
  type AddressErrors,
  type AddressField,
  type AddressFormValues,
} from '../lib/validation';
import type { Address } from '../types';
import { Modal } from './Modal';

interface AddressModalProps {
  open: boolean;
  onClose: () => void;
  addresses: Address[];
  selectedId: string;
  onSelect: (id: string) => void;
  onAdd: (address: Address) => void;
}

const LABEL_OPTIONS = ['Home', 'Work', 'Other'];

export function AddressModal({
  open,
  onClose,
  addresses,
  selectedId,
  onSelect,
  onAdd,
}: AddressModalProps) {
  const [mode, setMode] = useState<'list' | 'form'>('list');
  const [pendingId, setPendingId] = useState(selectedId);
  const [values, setValues] = useState<AddressFormValues>(EMPTY_ADDRESS_FORM);
  const [errors, setErrors] = useState<AddressErrors>({});
  const fullNameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setMode(addresses.length > 0 ? 'list' : 'form');
    setPendingId(selectedId);
    setValues(EMPTY_ADDRESS_FORM);
    setErrors({});
    // Reset only when the modal opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const switchToForm = () => {
    setValues(EMPTY_ADDRESS_FORM);
    setErrors({});
    setMode('form');
    window.requestAnimationFrame(() => fullNameRef.current?.focus());
  };

  const switchToList = () => {
    setErrors({});
    setMode('list');
  };

  const updateField = (field: AddressField, value: string) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    if (errors[field]) {
      setErrors((previous) => ({ ...previous, [field]: undefined }));
    }
  };

  const validateField = (field: AddressField) => {
    const nextErrors = validateAddress(values);
    const message = field === 'label' || field === 'line2' ? undefined : nextErrors[field];
    setErrors((previous) => ({ ...previous, [field]: message }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateAddress(values);
    setErrors(nextErrors);
    const firstInvalid = firstAddressErrorField(nextErrors);
    if (firstInvalid) {
      window.requestAnimationFrame(() => {
        document.getElementById(`address-${firstInvalid}`)?.focus();
      });
      return;
    }

    const address: Address = {
      id: generateAddressId(),
      label: values.label || 'Home',
      fullName: values.fullName.trim(),
      phone: values.phone.replace(/\D/g, ''),
      line1: values.line1.trim(),
      line2: values.line2.trim() || undefined,
      city: values.city.trim(),
      state: values.state.trim(),
      pincode: values.pincode.replace(/\D/g, ''),
    };
    onAdd(address);
    onClose();
  };

  const describedBy = (field: AddressField) =>
    errors[field] ? `address-${field}-error` : undefined;

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="address-modal-title"
      className="address-panel"
      variant="center"
    >
      <header className="modal-head">
        <div className="modal-head__title">
          <span className="modal-head__icon" aria-hidden="true">
            <MapPin size={20} strokeWidth={2.2} />
          </span>
          <div>
            <p className="eyebrow">{mode === 'list' ? 'SAVED ADDRESSES' : 'NEW ADDRESS'}</p>
            <h2 id="address-modal-title">
              {mode === 'list' ? 'Where should we deliver?' : 'Add a delivery address'}
            </h2>
          </div>
        </div>
        <button
          type="button"
          className="icon-btn icon-btn--solid"
          aria-label="Close address dialog"
          onClick={onClose}
        >
          <X size={20} strokeWidth={2.4} />
        </button>
      </header>

      {mode === 'list' ? (
        <>
          <div className="modal-body">
            <fieldset className="address-options">
              <legend className="sr-only">Choose a saved delivery address</legend>
              {addresses.map((address, index) => {
                const checked = pendingId === address.id;
                return (
                  <label
                    key={address.id}
                    className={`address-option${checked ? ' is-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="saved-address"
                      value={address.id}
                      checked={checked}
                      onChange={() => setPendingId(address.id)}
                      data-autofocus={index === 0 ? 'true' : undefined}
                    />
                    <span className="address-option__radio" aria-hidden="true">
                      {checked && <Check size={13} strokeWidth={3.2} />}
                    </span>
                    <span className="address-option__content">
                      <span className="address-option__top">
                        <strong>{address.fullName}</strong>
                        <span className="address-label">{address.label}</span>
                      </span>
                      <span className="address-option__lines">
                        {address.line1}
                        {address.line2 ? `, ${address.line2}` : ''}
                        <br />
                        {address.city}, {address.state} — {address.pincode}
                      </span>
                      <span className="address-option__phone">Phone: {formatPhone(address.phone)}</span>
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <button type="button" className="add-address-btn" onClick={switchToForm}>
              <span className="add-address-btn__icon" aria-hidden="true">
                <Plus size={19} strokeWidth={2.6} />
              </span>
              <span>
                <strong>Add a new address</strong>
                <small>It takes less than a minute</small>
              </span>
            </button>
          </div>

          <footer className="modal-foot">
            <button type="button" className="btn btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                onSelect(pendingId);
                onClose();
              }}
            >
              <Check size={17} strokeWidth={2.6} /> Deliver to this address
            </button>
          </footer>
        </>
      ) : (
        <form className="address-form" onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            <button type="button" className="back-inline" onClick={addresses.length > 0 ? switchToList : onClose}>
              <ArrowLeft size={16} strokeWidth={2.3} />{' '}
              {addresses.length > 0 ? 'Back to saved addresses' : 'Back to checkout'}
            </button>

            <p className="address-form__note">
              This is a demo checkout — feel free to use made-up details. Nothing is sent anywhere.
            </p>

            <div className="form-grid">
              <div className="field field--full">
                <label htmlFor="address-fullName">Full name</label>
                <input
                  ref={fullNameRef}
                  id="address-fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Aarav Sharma"
                  value={values.fullName}
                  onChange={(event) => updateField('fullName', event.target.value)}
                  onBlur={() => validateField('fullName')}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={describedBy('fullName')}
                />
                {errors.fullName && (
                  <p className="field-error" id="address-fullName-error" role="alert">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="address-phone">Phone number</label>
                <div className={`input-affix${errors.phone ? ' has-error' : ''}`}>
                  <span aria-hidden="true">+91</span>
                  <input
                    id="address-phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="98765 43210"
                    value={values.phone}
                    onChange={(event) => updateField('phone', sanitizePhoneInput(event.target.value))}
                    onBlur={() => validateField('phone')}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={describedBy('phone')}
                    maxLength={10}
                  />
                </div>
                {errors.phone && (
                  <p className="field-error" id="address-phone-error" role="alert">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="address-pincode">Pincode</label>
                <input
                  id="address-pincode"
                  name="pincode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="6 digits"
                  value={values.pincode}
                  onChange={(event) => updateField('pincode', sanitizePincodeInput(event.target.value))}
                  onBlur={() => validateField('pincode')}
                  aria-invalid={Boolean(errors.pincode)}
                  aria-describedby={describedBy('pincode')}
                  maxLength={6}
                />
                {errors.pincode && (
                  <p className="field-error" id="address-pincode-error" role="alert">
                    {errors.pincode}
                  </p>
                )}
              </div>

              <div className="field field--full">
                <label htmlFor="address-line1">Flat, house no., building</label>
                <input
                  id="address-line1"
                  name="line1"
                  type="text"
                  autoComplete="address-line1"
                  placeholder="e.g. 402, Sea Breeze Apartments, 14th Road"
                  value={values.line1}
                  onChange={(event) => updateField('line1', event.target.value)}
                  onBlur={() => validateField('line1')}
                  aria-invalid={Boolean(errors.line1)}
                  aria-describedby={describedBy('line1')}
                />
                {errors.line1 && (
                  <p className="field-error" id="address-line1-error" role="alert">
                    {errors.line1}
                  </p>
                )}
              </div>

              <div className="field field--full">
                <label htmlFor="address-line2">
                  Area, street, locality <span className="field-optional">(optional)</span>
                </label>
                <input
                  id="address-line2"
                  name="line2"
                  type="text"
                  autoComplete="address-line2"
                  placeholder="e.g. Bandra West"
                  value={values.line2}
                  onChange={(event) => updateField('line2', event.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="address-city">City</label>
                <input
                  id="address-city"
                  name="city"
                  type="text"
                  autoComplete="address-level2"
                  placeholder="e.g. Mumbai"
                  value={values.city}
                  onChange={(event) => updateField('city', event.target.value)}
                  onBlur={() => validateField('city')}
                  aria-invalid={Boolean(errors.city)}
                  aria-describedby={describedBy('city')}
                />
                {errors.city && (
                  <p className="field-error" id="address-city-error" role="alert">
                    {errors.city}
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="address-state">State</label>
                <input
                  id="address-state"
                  name="state"
                  type="text"
                  autoComplete="address-level1"
                  placeholder="e.g. Maharashtra"
                  value={values.state}
                  onChange={(event) => updateField('state', event.target.value)}
                  onBlur={() => validateField('state')}
                  aria-invalid={Boolean(errors.state)}
                  aria-describedby={describedBy('state')}
                />
                {errors.state && (
                  <p className="field-error" id="address-state-error" role="alert">
                    {errors.state}
                  </p>
                )}
              </div>

              <fieldset className="field field--full address-label-field">
                <legend>Save address as</legend>
                <div className="label-options">
                  {LABEL_OPTIONS.map((label) => (
                    <label
                      key={label}
                      className={`label-option${values.label === label ? ' is-selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="address-label"
                        value={label}
                        checked={values.label === label}
                        onChange={() => updateField('label', label)}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </div>

          <footer className="modal-foot">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={addresses.length > 0 ? switchToList : onClose}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn--primary">
              <Check size={17} strokeWidth={2.6} /> Save &amp; deliver here
            </button>
          </footer>
        </form>
      )}
    </Modal>
  );
}
