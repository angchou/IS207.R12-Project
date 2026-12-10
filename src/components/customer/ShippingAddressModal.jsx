import { useState } from "react";
import { X, Save, MapPin, AlertCircle } from "lucide-react";
import Dialog from "../common/Dialog";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import LoadingButton from "../common/LoadingButton";

const INPUT_CLASS =
  "w-full px-3.5 py-2.5 border border-[var(--border-divider)] bg-[var(--bg-main)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--btn-primary-default)]";

const LABEL_CLASS =
  "block text-xs font-black uppercase tracking-wider text-[var(--text-secondary)] mb-1.5";

export default function ShippingAddressModal({
  address = null,
  submitting = false,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(address);

  const [formData, setFormData] = useState({
    receiver_name: address?.receiver_name || "",
    phone_number: address?.phone_number || "",
    city: address?.city || "",
    district: address?.district || "",
    address: address?.address || "",
  });
  const [error, setError] = useState("");
  const { pending: localSubmitting, run } = useSubmitLock();
  const isBusy = Boolean(submitting || localSubmitting);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = {
      receiver_name: formData.receiver_name.trim(),
      phone_number: formData.phone_number.replace(/\s+/g, "").trim(),
      city: formData.city.trim(),
      district: formData.district.trim(),
      address: formData.address.trim(),
    };

    if (!cleaned.receiver_name) {
      setError("Please enter the recipient's full name.");
      return;
    }
    if (!/^[0-9]{10}$/.test(cleaned.phone_number)) {
      setError("Phone number must be exactly 10 digits (e.g. 0901234567).");
      return;
    }
    if (!cleaned.city) {
      setError("Please enter your city / province.");
      return;
    }
    if (!cleaned.district) {
      setError("Please enter your district.");
      return;
    }
    if (!cleaned.address) {
      setError("Please enter your street address, house number, or building.");
      return;
    }

    const result = await run(() => onSubmit(cleaned));
    if (result && !result.ok && result.message) {
      setError(result.message);
    }
  };

  return (
    <Dialog onClose={onClose} labelledBy="shipping-address-modal-title">
      <div className="flex items-center justify-between gap-3 bg-[var(--bg-dark)] p-4 text-[var(--text-inverse)]">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-full bg-[var(--btn-primary-default)] text-[var(--text-inverse)]">
            <MapPin size={16} />
          </div>
          <div>
            <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[var(--btn-secondary-default)]">
              Shipping Address Book
            </span>
            <h2 id="shipping-address-modal-title" className="text-lg font-black">
              {isEditing ? "Edit Delivery Address" : "Add New Delivery Address"}
            </h2>
          </div>
        </div>
        <button
          type="button"
          disabled={isBusy}
          onClick={onClose}
          aria-label="Close address form"
          className="rounded-full p-2 hover:bg-[var(--btn-primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6 space-y-4"
      >
        {error && (
          <div className="p-3 bg-[var(--bg-badge-discount)] border border-[var(--status-error)]/40 text-[var(--status-error)] text-xs font-bold flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="addr-receiver" className={LABEL_CLASS}>
              Recipient Name <span className="text-[var(--status-error)]">*</span>
            </label>
            <input
              id="addr-receiver"
              type="text"
              value={formData.receiver_name}
              onChange={(e) => handleChange("receiver_name", e.target.value)}
              placeholder="e.g. Nguyen Van A"
              className={`${INPUT_CLASS} font-semibold`}
              maxLength={255}
              required
            />
          </div>

          <div>
            <label htmlFor="addr-phone" className={LABEL_CLASS}>
              Phone Number (10 digits){" "}
              <span className="text-[var(--status-error)]">*</span>
            </label>
            <input
              id="addr-phone"
              type="tel"
              inputMode="numeric"
              value={formData.phone_number}
              onChange={(e) =>
                handleChange(
                  "phone_number",
                  e.target.value.replace(/[^0-9]/g, "").slice(0, 10),
                )
              }
              placeholder="0901234567"
              className={`${INPUT_CLASS} font-semibold`}
              maxLength={10}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="addr-city" className={LABEL_CLASS}>
              City / Province <span className="text-[var(--status-error)]">*</span>
            </label>
            <input
              id="addr-city"
              type="text"
              value={formData.city}
              onChange={(e) => handleChange("city", e.target.value)}
              placeholder="e.g. Ho Chi Minh City"
              className={INPUT_CLASS}
              maxLength={255}
              required
            />
          </div>

          <div>
            <label htmlFor="addr-district" className={LABEL_CLASS}>
              District <span className="text-[var(--status-error)]">*</span>
            </label>
            <input
              id="addr-district"
              type="text"
              value={formData.district}
              onChange={(e) => handleChange("district", e.target.value)}
              placeholder="e.g. District 1"
              className={INPUT_CLASS}
              maxLength={255}
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="addr-street" className={LABEL_CLASS}>
            Street Address <span className="text-[var(--status-error)]">*</span>
          </label>
          <textarea
            id="addr-street"
            rows={2}
            value={formData.address}
            onChange={(e) => handleChange("address", e.target.value)}
            placeholder="House number, street name, ward, apartment..."
            className={`${INPUT_CLASS} resize-none`}
            maxLength={255}
            required
          />
        </div>

        <div className="pt-4 border-t border-[var(--border-light)] flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full text-xs font-bold uppercase text-[var(--text-secondary)] border-2 border-[var(--border-divider)] hover:border-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <LoadingButton
            type="submit"
            loading={isBusy}
            loadingText="Saving..."
            icon={<Save size={15} />}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-xs font-black uppercase bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] text-[var(--text-inverse)] shadow-[var(--shadow-sm)] transition-colors cursor-pointer"
          >
            {isEditing ? "Save Changes" : "Save Address"}
          </LoadingButton>
        </div>
      </form>
    </Dialog>
  );
}
