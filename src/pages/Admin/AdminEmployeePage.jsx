import { useState, useEffect, useCallback, useRef } from "react";
import {
  Search,
  UserPlus,
  UserCog,
  Users,
  Shield,
  Truck,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  createAdminEmployeeApi,
  deleteAdminEmployeeApi,
  fetchAdminEmployeesApi,
  updateAdminEmployeeApi,
} from "../../api/adminApi";
import AdminKpiCard from "../../components/admin/AdminKpiCard";
import AccountTableRow from "../../components/admin/AccountTableRow";
import AccountFormModal from "../../components/admin/AccountFormModal";
import Pagination from "../../components/common/Pagination";
import { useDebounce } from "../../hooks/useDebounce";
import {
  PAGE_SIZE_PRESETS,
  useResponsivePage,
} from "../../hooks/useResponsivePageSize";
import { scrollToSectionTop } from "../../utils/scroll";
import { useSubmitLock } from "../../hooks/useSubmitLock";

// Vai trò mặc định khớp với bảng roles trong database (2: Admin, 3: Shipper)
const DEFAULT_STAFF_ROLES = [
  { role_id: 2, role_name: "Admin", display_name: "Administrator" },
  { role_id: 3, role_name: "Shipper", display_name: "Delivery Staff" },
];

function extractApiError(err, fallback) {
  const data = err?.response?.data;
  if (data?.errors) {
    const firstKey = Object.keys(data.errors)[0];
    if (firstKey && Array.isArray(data.errors[firstKey]) && data.errors[firstKey][0]) {
      return data.errors[firstKey][0];
    }
  }
  return data?.message || fallback;
}

export default function AdminEmployeePage() {
  const [accounts, setAccounts] = useState([]);
  const [staffRoles, setStaffRoles] = useState(DEFAULT_STAFF_ROLES);
  const [meta, setMeta] = useState({
    total: 0,
    admins: 0,
    shippers: 0,
    filtered_total: 0,
    current_page: 1,
    per_page: 10,
    last_page: 1,
  });
  const [selectedRoleId, setSelectedRoleId] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);
  const { page, perPage, setPage } = useResponsivePage(
    PAGE_SIZE_PRESETS.ADMIN_TABLE,
  );
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const tableTopRef = useRef(null);

  const normalizedSearch = debouncedSearch.trim();
  const queryKey = `${selectedRoleId}|${normalizedSearch}|${page}|${perPage}|${refreshTick}`;
  const loading = loadedKey !== queryKey;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const { isKeyPending: isDeletingAccount, runKey: runDeleteAccount } =
    useSubmitLock();

  const triggerToast = useCallback((text, type = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3200);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchAdminEmployeesApi({
      role_id: selectedRoleId > 0 ? selectedRoleId : undefined,
      search: normalizedSearch || undefined,
      page,
      per_page: perPage,
    })
      .then((res) => {
        if (cancelled) return;
        if (Array.isArray(res?.data)) setAccounts(res.data);
        if (Array.isArray(res?.roles) && res.roles.length > 0) {
          setStaffRoles(res.roles);
        }
        if (res?.meta) {
          setMeta((prev) => ({ ...prev, ...res.meta }));
        }
      })
      .catch((err) => {
        if (cancelled) return;
        triggerToast(
          extractApiError(err, "Unable to load staff accounts from server."),
          "error",
        );
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(queryKey);
      });

    return () => {
      cancelled = true;
    };
  }, [
    selectedRoleId,
    normalizedSearch,
    page,
    perPage,
    refreshTick,
    queryKey,
    triggerToast,
  ]);

  const getRoleName = (roleId, fallbackName) =>
    fallbackName ||
    staffRoles.find((r) => r.role_id === Number(roleId))?.role_name ||
    "Shipper";

  const roleStats = {
    total: Number(meta.total ?? 0),
    admins: Number(meta.admins ?? 0),
    shippers: Number(meta.shippers ?? 0),
  };

  const handleSelectRole = (nextRoleId) => {
    setSelectedRoleId(nextRoleId);
    setPage(1);
  };

  const handleSearchChange = (nextValue) => {
    setSearchQuery(nextValue);
    setPage(1);
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    scrollToSectionTop(tableTopRef.current);
  };

  const openCreateModal = () => {
    setEditingAccount(null);
    setIsModalOpen(true);
  };

  const openEditModal = (account) => {
    setEditingAccount(account);
    setIsModalOpen(true);
  };

  const handleSaveAccount = async (formValues) => {
    try {
      if (editingAccount) {
        const res = await updateAdminEmployeeApi(editingAccount.account_id, {
          username: formValues.username,
          email: formValues.email,
          role_id: Number(formValues.role_id),
          password: formValues.password || "",
        });
        setRefreshTick((t) => t + 1);
        triggerToast(
          res?.message ||
            `Updated account "${formValues.username}" successfully.`,
        );
      } else {
        const res = await createAdminEmployeeApi({
          username: formValues.username,
          email: formValues.email,
          role_id: Number(formValues.role_id),
          password: formValues.password,
        });
        setPage(1);
        setRefreshTick((t) => t + 1);
        triggerToast(
          res?.message ||
            `Created new ${getRoleName(formValues.role_id)} account "${formValues.username}".`,
        );
      }

      setIsModalOpen(false);
      setEditingAccount(null);
    } catch (err) {
      triggerToast(
        extractApiError(err, "Failed to save staff account."),
        "error",
      );
    }
  };

  const handleDeleteAccount = async (account) => {
    const isAdminAccount =
      account.role_name?.toLowerCase() === "admin" || account.role_id === 2;
    if (isAdminAccount && roleStats.admins <= 1) {
      triggerToast(
        "Cannot delete the last remaining Administrator account.",
        "error",
      );
      return;
    }

    await runDeleteAccount(account.account_id, async () => {
      try {
        const res = await deleteAdminEmployeeApi(account.account_id);
        if (accounts.length <= 1 && page > 1) {
          setPage((p) => Math.max(1, p - 1));
        } else {
          setRefreshTick((t) => t + 1);
        }
        triggerToast(res?.message || `Removed account "${account.username}".`);
      } catch (err) {
        triggerToast(
          extractApiError(err, "Unable to delete staff account."),
          "error",
        );
      }
    });
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[var(--bg-main)] text-[var(--text-primary)] selection:bg-[var(--border-active)] selection:text-[var(--text-inverse)] pt-[72px]">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 shadow-[var(--shadow-lg)] border-2 border-[var(--border-light)] bg-[var(--bg-dark)] text-[var(--text-inverse)]">
          {toastMessage.type === "error" ? (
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
          <span className="text-sm font-bold">{toastMessage.text}</span>
        </div>
      )}

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-8 w-full space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b-2 border-[var(--border-divider)] pb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-black text-[var(--btn-primary-default)] uppercase tracking-wider mb-2 bg-[var(--bg-badge-discount)] px-3.5 py-1 rounded-full border border-[var(--border-active)]/20">
              <UserCog size={14} /> Store Staff Directory
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] uppercase tracking-tight">
              Staff Account Management
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] font-medium mt-1">
              Create new Administrator or Delivery Staff accounts and update
              store staff account information.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-black uppercase tracking-wider bg-[var(--btn-primary-default)] hover:bg-[var(--btn-primary-hover)] active:bg-[var(--btn-primary-active)] text-[var(--text-inverse)] shadow-[var(--shadow-md)] transition-all cursor-pointer self-start lg:self-auto"
          >
            <UserPlus size={16} /> Add Admin / Delivery Staff
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <AdminKpiCard
            title="Total Store Staff"
            value={roleStats.total}
            subtext="Active staff accounts"
            icon={<Users size={22} />}
            accentColor="var(--btn-primary-default)"
          />
          <AdminKpiCard
            title="Administrators"
            value={roleStats.admins}
            subtext="Full store access"
            icon={<Shield size={22} />}
            accentColor="var(--btn-secondary-default)"
          />
          <AdminKpiCard
            title="Delivery Staff"
            value={roleStats.shippers}
            subtext="Active shippers"
            icon={<Truck size={22} />}
            accentColor="var(--status-info)"
          />
        </div>

        <div
          ref={tableTopRef}
          className="bg-[var(--bg-surface)] border-2 border-[var(--border-divider)] shadow-[var(--shadow-sm)] overflow-hidden scroll-mt-24"
        >
          <div className="p-6 border-b-2 border-[var(--border-divider)] flex flex-col xl:flex-row justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => handleSelectRole(0)}
                className={`px-4 py-2 rounded-full text-xs font-bold uppercase whitespace-nowrap border transition-all cursor-pointer ${
                  selectedRoleId === 0
                    ? "bg-[var(--btn-primary-default)] text-[var(--text-inverse)] border-[var(--btn-primary-default)]"
                    : "bg-[var(--bg-main)] text-[var(--text-secondary)] border-[var(--border-divider)] hover:border-[var(--btn-primary-default)]"
                }`}
              >
                All Staff ({roleStats.total})
              </button>

              {staffRoles.map((role) => {
                const isActive = selectedRoleId === role.role_id;
                return (
                  <button
                    key={role.role_id}
                    type="button"
                    onClick={() => handleSelectRole(role.role_id)}
                    className={`px-4 py-2 rounded-full text-xs font-bold uppercase whitespace-nowrap border transition-all cursor-pointer ${
                      isActive
                        ? "bg-[var(--btn-primary-default)] text-[var(--text-inverse)] border-[var(--btn-primary-default)]"
                        : "bg-[var(--bg-main)] text-[var(--text-secondary)] border-[var(--border-divider)] hover:border-[var(--btn-primary-default)]"
                    }`}
                  >
                    {role.display_name}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full xl:w-80">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search by username or email..."
                className="w-full pl-10 pr-4 py-2 rounded-full border border-[var(--border-divider)] bg-[var(--bg-main)] text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--btn-primary-default)]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="bg-[var(--bg-subtle)] text-[var(--text-primary)] text-xs font-black uppercase tracking-wider border-b-2 border-[var(--border-divider)]">
                  <th className="px-6 py-4">Account</th>
                  <th className="px-6 py-4">Email Address</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Created Date</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody
                className={`divide-y divide-[var(--border-light)] text-sm transition-opacity ${
                  loading && accounts.length > 0 ? "opacity-60" : ""
                }`}
              >
                {loading && accounts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-xs font-medium text-[var(--text-muted)]"
                    >
                      Loading staff accounts...
                    </td>
                  </tr>
                ) : accounts.length > 0 ? (
                  accounts.map((acc) => (
                    <AccountTableRow
                      key={acc.account_id}
                      account={acc}
                      roleName={getRoleName(acc.role_id, acc.role_name)}
                      deleting={isDeletingAccount(acc.account_id)}
                      onEdit={openEditModal}
                      onDelete={handleDeleteAccount}
                    />
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-xs font-medium text-[var(--text-muted)]"
                    >
                      No staff accounts match your search criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={meta.current_page || page}
            totalPages={meta.last_page || 1}
            totalItems={meta.filtered_total ?? accounts.length}
            perPage={meta.per_page || perPage}
            onPageChange={handlePageChange}
            variant="embedded"
          />
        </div>
      </div>

      {isModalOpen && (
        <AccountFormModal
          account={editingAccount}
          roles={staffRoles}
          existingEmails={accounts.map((a) => a.email)}
          onClose={() => {
            setIsModalOpen(false);
            setEditingAccount(null);
          }}
          onSubmit={handleSaveAccount}
        />
      )}
    </div>
  );
}
