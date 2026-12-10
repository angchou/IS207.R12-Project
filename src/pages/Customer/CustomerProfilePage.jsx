import { useEffect, useState, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import {
  User,
  Mail,
  Lock,
  Coins,
  MapPin,
  Phone,
  Plus,
  Edit,
  Trash2,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import {
  createShippingInfoApi,
  deleteShippingInfoApi,
  fetchProfileApi,
  updateProfileApi,
  updateShippingInfoApi,
} from "../../api/customerApi";
import { useAuthStore } from "../../store/useAuthStore";
import ShippingAddressModal from "../../components/customer/ShippingAddressModal";
import ConfirmDeleteModal from "../../components/common/ConfirmDeleteModal";
import LoadingButton from "../../components/common/LoadingButton";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import Pagination from "../../components/common/Pagination";
import { useClientPagination } from "../../hooks/useClientPagination";
import {
  PAGE_SIZE_PRESETS,
  useResponsivePageSize,
} from "../../hooks/useResponsivePageSize";
import { scrollToSectionTop } from "../../utils/scroll";

const INPUT_CLASS =
  "w-full px-3.5 py-2.5 border border-[var(--border-divider)] bg-[var(--bg-main)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--btn-primary-default)]";

const LABEL_CLASS =
  "block text-xs font-black uppercase tracking-wider text-[var(--text-secondary)] mb-1.5";

function extractApiError(err, fallback) {
  const data = err?.response?.data;
  if (data?.errors) {
    const firstKey = Object.keys(data.errors)[0];
    if (
      firstKey &&
      Array.isArray(data.errors[firstKey]) &&
      data.errors[firstKey][0]
    ) {
      return data.errors[firstKey][0];
    }
  }
  return data?.message || fallback;
}

export default function CustomerProfilePage() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);

  const isLoggedIn = Boolean(token && user);

  const [profile, setProfile] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(isLoggedIn);

  // Account info form
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const { pending: savingProfile, run: runSaveProfile } = useSubmitLock();

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const { pending: savingPassword, run: runSavePassword } = useSubmitLock();

  // Shipping address modals
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const { pending: savingAddress, run: runSaveAddress } = useSubmitLock();
  const [deletingAddress, setDeletingAddress] = useState(null);
  const { pending: deletingAddressBusy, run: runDeleteAddress } =
    useSubmitLock();

  // Toast feedback
  const [toast, setToast] = useState(null);
  const addressesSectionRef = useRef(null);

  const triggerToast = useCallback((text, type = "success") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    if (!isLoggedIn) {
      return;
    }

    let cancelled = false;
    fetchProfileApi()
      .then((res) => {
        if (cancelled) return;
        const data = res?.data;
        if (data) {
          setProfile(data);
          setUsername(data.username || "");
          setEmail(data.email || "");
          setAddresses(
            Array.isArray(data.shipping_infos) ? data.shipping_infos : [],
          );
          updateUser({
            username: data.username,
            email: data.email,
            point: data.point,
          });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        triggerToast(
          extractApiError(err, "Unable to load profile details."),
          "error",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, triggerToast, updateUser]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedUsername) {
      triggerToast("Username cannot be empty.", "error");
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      triggerToast("Please enter a valid email address.", "error");
      return;
    }

    await runSaveProfile(async () => {
      try {
        const res = await updateProfileApi({
          username: trimmedUsername,
          email: trimmedEmail,
        });
        const updated = res?.data;
        if (updated) {
          setProfile((prev) => ({ ...(prev || {}), ...updated }));
          setUsername(updated.username);
          setEmail(updated.email);
          updateUser({
            username: updated.username,
            email: updated.email,
            point: updated.point,
          });
        }
        triggerToast(res?.message || "Profile updated successfully.");
      } catch (err) {
        triggerToast(
          extractApiError(err, "Failed to update profile details."),
          "error",
        );
      }
    });
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      triggerToast("Please enter your current password.", "error");
      return;
    }
    if (newPassword.length < 6) {
      triggerToast("New password must be at least 6 characters.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      triggerToast("Password confirmation does not match.", "error");
      return;
    }

    await runSavePassword(async () => {
      try {
        const res = await updateProfileApi({
          current_password: currentPassword,
          password: newPassword,
          password_confirmation: confirmPassword,
        });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        triggerToast(res?.message || "Password updated successfully.");
      } catch (err) {
        triggerToast(
          extractApiError(err, "Failed to update password."),
          "error",
        );
      }
    });
  };

  const openAddAddressModal = () => {
    setEditingAddress(null);
    setIsAddressModalOpen(true);
  };

  const openEditAddressModal = (addr) => {
    setEditingAddress(addr);
    setIsAddressModalOpen(true);
  };

  const handleSaveAddress = async (payload) =>
    runSaveAddress(async () => {
      try {
        if (editingAddress) {
          const res = await updateShippingInfoApi(
            editingAddress.info_id,
            payload,
          );
          const updated = res?.data;
          if (updated) {
            setAddresses((prev) =>
              prev.map((item) =>
                item.info_id === updated.info_id ? updated : item,
              ),
            );
          }
          triggerToast(res?.message || "Shipping address updated.");
        } else {
          const res = await createShippingInfoApi(payload);
          const created = res?.data;
          if (created) {
            setAddresses((prev) => [created, ...prev]);
          }
          triggerToast(res?.message || "Shipping address added.");
        }
        setIsAddressModalOpen(false);
        setEditingAddress(null);
        return { ok: true };
      } catch (err) {
        const message = extractApiError(err, "Unable to save shipping address.");
        triggerToast(message, "error");
        return { ok: false, message };
      }
    });

  const handleConfirmDeleteAddress = async () => {
    if (!deletingAddress) return;
    await runDeleteAddress(async () => {
      try {
        const res = await deleteShippingInfoApi(deletingAddress.info_id);
        setAddresses((prev) =>
          prev.filter((item) => item.info_id !== deletingAddress.info_id),
        );
        triggerToast(res?.message || "Shipping address deleted.");
        setDeletingAddress(null);
      } catch (err) {
        triggerToast(
          extractApiError(err, "Unable to delete shipping address."),
          "error",
        );
      }
    });
  };

  const addressesPerPage = useResponsivePageSize(
    PAGE_SIZE_PRESETS.ADDRESS_GRID,
  );
  const addressesPager = useClientPagination(addresses, addressesPerPage);

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      })
    : null;

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] font-sans pb-14">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed left-4 right-4 bottom-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 flex items-center gap-3 px-5 py-3.5 shadow-[var(--shadow-lg)] border-2 border-[var(--border-light)] bg-[var(--bg-dark)] text-[var(--text-inverse)]">
          {toast.type === "error" ? (
            <AlertCircle
              size={20}
              className="text-[var(--status-error)] shrink-0"
            />
          ) : (
            <CheckCircle2
              size={20}
              className="text-[var(--btn-secondary-default)] shrink-0"
            />
          )}
          <span className="text-sm font-bold">{toast.text}</span>
        </div>
      )}

      {/* Header Banner */}
      <section className="bg-[var(--bg-dark)] text-[var(--text-inverse)] border-b-4 border-[var(--btn-primary-default)] py-8">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
              My Profile & Delivery Addresses
            </h1>
            <p className="text-xs text-[var(--border-light)] mt-1">
              {isLoggedIn
                ? `@${profile?.username || user.username} • ${profile?.email || user.email}${memberSince ? ` • Member since ${memberSince}` : ""}`
                : "Sign in to manage your personal details and saved delivery addresses."}
            </p>
          </div>

          {isLoggedIn && (
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-surface)]/10 border border-[var(--btn-secondary-default)]/40 px-4 py-2 self-start sm:self-auto">
              <Coins
                size={18}
                className="text-[var(--btn-secondary-default)]"
              />
              <div className="text-left">
                <span className="text-sm font-black text-[var(--btn-secondary-default)]">
                  {profile?.point ?? user?.point ?? 0} PTS
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 space-y-8">
        {!isLoggedIn ? (
          <div className="bg-[var(--bg-surface)] border-2 border-dashed border-[var(--border-divider)] p-10 text-center space-y-3">
            <Lock
              size={32}
              aria-hidden="true"
              className="mx-auto text-[var(--btn-primary-default)]"
            />
            <p className="text-base font-black uppercase text-[var(--text-primary)]">
              Sign in to manage your account
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              Log in to update your profile information, change your password,
              and manage saved delivery addresses.
            </p>
            <Link
              to="/auth/login?redirect=/profile"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] text-[var(--text-inverse)] font-black text-xs uppercase transition-colors"
            >
              Sign In
            </Link>
          </div>
        ) : loading ? (
          <div className="bg-[var(--bg-surface)] border-2 border-[var(--border-light)] p-10 text-center space-y-2">
            <RefreshCw
              size={24}
              className="animate-spin mx-auto text-[var(--btn-primary-default)]"
            />
            <p className="text-xs font-bold uppercase text-[var(--text-secondary)]">
              Loading your profile...
            </p>
          </div>
        ) : (
          <>
            {/* Section 1: Account Info & Security */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Personal Details Form */}
              <div className="bg-[var(--bg-surface)] border-2 border-[var(--border-divider)] shadow-[var(--shadow-sm)] p-6 space-y-5">
                <div className="border-b border-[var(--border-light)] pb-3 flex items-center gap-2.5">
                  <div className="p-2 rounded-full bg-[var(--bg-subtle)] text-[var(--btn-primary-default)]">
                    <User size={18} />
                  </div>
                  <div>
                    <h2 className="text-base font-black uppercase text-[var(--text-primary)]">
                      Personal Information
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Update your display username and contact email.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div>
                    <label htmlFor="profile-username" className={LABEL_CLASS}>
                      Username
                    </label>
                    <div className="relative">
                      <User
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                      />
                      <input
                        id="profile-username"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className={`${INPUT_CLASS} pl-10 font-semibold`}
                        maxLength={255}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="profile-email" className={LABEL_CLASS}>
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                      />
                      <input
                        id="profile-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`${INPUT_CLASS} pl-10 font-semibold`}
                        maxLength={255}
                        required
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <LoadingButton
                      type="submit"
                      loading={savingProfile}
                      loadingText="Saving..."
                      icon={<Save size={15} />}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-black uppercase bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] text-[var(--text-inverse)] shadow-[var(--shadow-sm)] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      Save Profile
                    </LoadingButton>
                  </div>
                </form>
              </div>

              {/* Change Password Form */}
              <div className="bg-[var(--bg-surface)] border-2 border-[var(--border-divider)] shadow-[var(--shadow-sm)] p-6 space-y-5">
                <div className="border-b border-[var(--border-light)] pb-3 flex items-center gap-2.5">
                  <div className="p-2 rounded-full bg-[var(--bg-subtle)] text-[var(--btn-secondary-default)]">
                    <ShieldCheck size={18} />
                  </div>
                  <div>
                    <h2 className="text-base font-black uppercase text-[var(--text-primary)]">
                      Change Password
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Keep your account secure with a strong password.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSavePassword} className="space-y-4">
                  <div>
                    <label htmlFor="current-password" className={LABEL_CLASS}>
                      Current Password
                    </label>
                    <div className="relative">
                      <input
                        id="current-password"
                        type={showCurrentPw ? "text" : "password"}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        className={`${INPUT_CLASS} pr-10`}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPw((v) => !v)}
                        aria-label="Toggle current password visibility"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {showCurrentPw ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="new-password" className={LABEL_CLASS}>
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          id="new-password"
                          type={showNewPw ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min. 6 characters"
                          className={`${INPUT_CLASS} pr-10`}
                          minLength={6}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPw((v) => !v)}
                          aria-label="Toggle new password visibility"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="confirm-password" className={LABEL_CLASS}>
                        Confirm New Password
                      </label>
                      <input
                        id="confirm-password"
                        type={showNewPw ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className={INPUT_CLASS}
                        minLength={6}
                        required
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <LoadingButton
                      type="submit"
                      loading={savingPassword}
                      loadingText="Updating..."
                      spinnerSize={14}
                      icon={<Lock size={14} />}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-black uppercase bg-[var(--bg-dark)] hover:bg-[var(--text-primary)] text-[var(--text-inverse)] shadow-[var(--shadow-sm)] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      Update Password
                    </LoadingButton>
                  </div>
                </form>
              </div>
            </div>

            {/* Section 2: Saved Shipping Addresses */}
            <div
              ref={addressesSectionRef}
              className="bg-[var(--bg-surface)] border-2 border-[var(--border-divider)] shadow-[var(--shadow-sm)] overflow-hidden"
            >
              <div className="p-6 border-b-2 border-[var(--border-divider)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-full bg-[var(--bg-subtle)] text-[var(--btn-primary-default)]">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <h2 className="text-lg font-black uppercase text-[var(--text-primary)]">
                      Saved Delivery Addresses ({addresses.length})
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Manage shipping addresses used during quick checkout.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openAddAddressModal}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-wider bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] text-[var(--text-inverse)] shadow-[var(--shadow-sm)] transition-colors cursor-pointer self-start sm:self-auto"
                >
                  <Plus size={15} /> Add New Address
                </button>
              </div>

              <div className="p-6">
                {addresses.length === 0 ? (
                  <div className="border-2 border-dashed border-[var(--border-divider)] bg-[var(--bg-main)] p-10 text-center space-y-3">
                    <MapPin
                      size={28}
                      className="mx-auto text-[var(--text-muted)]"
                    />
                    <p className="text-sm font-black uppercase text-[var(--text-primary)]">
                      No saved shipping addresses yet
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Add your home or office address for faster one-tap
                      checkout.
                    </p>
                    <button
                      type="button"
                      onClick={openAddAddressModal}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-black uppercase bg-[var(--btn-primary-default)] text-[var(--text-inverse)] cursor-pointer"
                    >
                      <Plus size={14} /> Add Your First Address
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {addressesPager.paginatedItems.map((addr) => (
                      <div
                        key={addr.info_id}
                        className="border-2 border-[var(--border-light)] hover:border-[var(--btn-primary-default)]/50 bg-[var(--bg-main)] p-4 flex flex-col justify-between gap-4 transition-colors"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="font-black text-sm text-[var(--text-primary)] flex items-center gap-1.5">
                              <User
                                size={14}
                                className="text-[var(--btn-primary-default)] shrink-0"
                              />
                              {addr.receiver_name}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-divider)] text-xs font-bold text-[var(--text-secondary)]">
                              <Phone size={11} />
                              {addr.phone_number}
                            </span>
                          </div>

                          <div className="flex items-start gap-2 text-xs text-[var(--text-secondary)] leading-relaxed">
                            <MapPin
                              size={14}
                              className="text-[var(--btn-secondary-default)] shrink-0 mt-0.5"
                            />
                            <span>
                              <strong className="text-[var(--text-primary)]">
                                {addr.address}
                              </strong>
                              , {addr.district}, {addr.city}
                            </span>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[var(--border-light)] flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditAddressModal(addr)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-divider)] hover:border-[var(--btn-primary-default)] hover:text-[var(--btn-primary-default)] transition-colors cursor-pointer"
                          >
                            <Edit size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingAddress(addr)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-[var(--bg-surface)] text-[var(--status-error)] border border-[var(--border-divider)] hover:border-[var(--status-error)] hover:bg-[var(--bg-badge-discount)] transition-colors cursor-pointer"
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {addresses.length > 0 && (
                <Pagination
                  currentPage={addressesPager.currentPage}
                  totalPages={addressesPager.totalPages}
                  totalItems={addressesPager.totalItems}
                  perPage={addressesPager.perPage}
                  onPageChange={(nextPage) => {
                    addressesPager.setPage(nextPage);
                    scrollToSectionTop(addressesSectionRef.current);
                  }}
                  variant="embedded"
                />
              )}
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Shipping Address Modal */}
      {isAddressModalOpen && (
        <ShippingAddressModal
          address={editingAddress}
          submitting={savingAddress}
          onClose={() => {
            setIsAddressModalOpen(false);
            setEditingAddress(null);
          }}
          onSubmit={handleSaveAddress}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingAddress && (
        <ConfirmDeleteModal
          title="Delete Delivery Address"
          message={`Remove "${deletingAddress.receiver_name} — ${deletingAddress.address}, ${deletingAddress.district}" from your saved addresses?`}
          confirmLabel="Delete Address"
          loading={deletingAddressBusy}
          onCancel={() => !deletingAddressBusy && setDeletingAddress(null)}
          onConfirm={handleConfirmDeleteAddress}
        />
      )}
    </div>
  );
}
