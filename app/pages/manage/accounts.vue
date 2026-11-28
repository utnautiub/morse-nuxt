<script setup lang="ts">
import { Building2, Download, FileSpreadsheet, KeyRound, KeySquare, Lock, LockOpen, Pencil, Plus, Search, Trash2, Upload, UserPlus, X } from '@lucide/vue'
import type { AppRole, Profile, Unit } from '~/types/account'
import { normalizeUsername, ROLE_LABEL, USERNAME_RE, usernameFromName } from '~/types/account'
import { saveFile } from '~/utils/files'
import { accountTemplate, readAccounts, writeTable, type AccountRow } from '~/utils/xlsx'

useHead({ title: 'Tài khoản' })
const auth = useAuth()
const m = useManage()
const dialog = useSystemDialog()
const { push } = useToast()
// Phân cấp: tiểu đoàn (admin) lo đại đội; đại đội lo trung đội + học viên; trung đội lo học viên.
const role = computed(() => auth.profile.value?.role)
const isAdmin = computed(() => role.value === 'admin')
const isCompany = computed(() => role.value === 'company')
/** Cán bộ quản lý nhiều đơn vị (chọn được đơn vị, vai trò). */
const wide = computed(() => isAdmin.value || isCompany.value)
const companies = computed(() => auth.units.value.filter(u => u.kind === 'company'))
const myCompany = computed(() => isCompany.value ? auth.units.value.find(u => u.id === auth.profile.value?.unit_id) ?? null : null)

// ---------------------------------------------------------------- danh sách tài khoản
const filterUnit = ref('')
const childIds = (companyId: string) => auth.units.value.filter(u => u.parent_id === companyId).map(u => u.id)
const unitOptions = computed(() => {
  if (isAdmin.value) return [{ value: '', label: 'Toàn tiểu đoàn' }, ...companies.value.map(c => ({ value: `c:${c.id}`, label: c.name })), ...m.platoons.value.map(u => ({ value: u.id, label: m.platoonLabel(u.id) }))]
  if (isCompany.value) return [{ value: '', label: `Cả ${myCompany.value?.name ?? 'đại đội'}` }, ...m.platoons.value.map(u => ({ value: u.id, label: u.name }))]
  return m.platoons.value.map(u => ({ value: u.id, label: u.name }))
})
watch(unitOptions, (o) => { if (!o.some(x => x.value === filterUnit.value)) filterUnit.value = o[0]?.value ?? '' }, { immediate: true })
/** Trung đội đang lọc (để điền sẵn khi thêm / nhập). */
const filterPlatoon = computed(() => m.platoons.value.find(u => u.id === filterUnit.value)?.id ?? '')
watch(unitOptions, (o) => { if (!o.some(x => x.value === filterUnit.value)) filterUnit.value = o[0]?.value ?? '' }, { immediate: true })

// Danh sách có bộ nhớ đệm theo bộ lọc: chuyển trang qua lại hiện ngay, tải mới ở nền.
const { data: peopleData, pending, refresh: load } = useCached(
  // Khóa gồm cả phạm vi trung đội: danh sách đơn vị tải xong sau ⇒ tự tải lại đúng phạm vi.
  () => auth.profile.value && (isAdmin.value || m.platoons.value.length) ? `people:${auth.profile.value.id}:${filterUnit.value}:${m.platoons.value.length}` : '',
  async () => {
    const sb = useSupabase()
    if (!sb) return [] as Profile[]
    let q = sb.from('profiles').select('*').neq('role', 'independent').order('full_name')
    const f = filterUnit.value
    if (f.startsWith('c:')) q = q.in('unit_id', [f.slice(2), ...childIds(f.slice(2))])
    else if (f) q = q.eq('unit_id', f)
    else if (isCompany.value) q = q.in('unit_id', [...m.platoons.value.map(u => u.id), auth.profile.value?.unit_id ?? ''])
    else if (!isAdmin.value) q = q.eq('unit_id', auth.profile.value?.unit_id ?? '')
    const { data, error } = await q
    if (error) throw new Error(error.message)
    return ((data || []) as Profile[]).filter(p => p.id !== auth.profile.value?.id)
  },
)
const people = computed<Profile[]>(() => peopleData.value ?? [])

// ---- Bộ lọc nhanh trên danh sách (lọc ngay trên máy, không tải lại)
const q = ref('')
// Tiểu đoàn mặc định chỉ xem cán bộ đại đội (không quản lý chi tiết từng học viên).
const fRole = ref('')
watch(isAdmin, (v) => { if (v && !fRole.value) fRole.value = 'company' }, { immediate: true })
const fStatus = ref('')
const sortBy = ref('name')
const roleFilterOptions = computed(() => [
  { value: '', label: 'Mọi vai trò' },
  ...(['company', 'platoon', 'student', 'admin'] as AppRole[]).filter(r => r === fRole.value || people.value.some(p => p.role === r)).map(r => ({ value: r, label: ROLE_LABEL[r] })),
])
const statusOptions = [
  { value: '', label: 'Mọi trạng thái' }, { value: 'active', label: 'Hoạt động' },
  { value: 'pending', label: 'Chưa đổi mật khẩu' }, { value: 'locked', label: 'Đã khóa' },
]
const sortOptions = [{ value: 'name', label: 'Tên A → Z' }, { value: 'unit', label: 'Theo đơn vị' }, { value: 'new', label: 'Mới tạo trước' }]
const fold = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()
const statusOf = (p: Profile) => p.disabled ? 'locked' : p.must_change_password ? 'pending' : 'active'
const shown = computed<Profile[]>(() => {
  const needle = fold(q.value.trim())
  const list = people.value.filter(p => (!fRole.value || p.role === fRole.value)
    && (!fStatus.value || statusOf(p) === fStatus.value)
    && (!needle || fold(`${p.full_name} ${p.username} ${m.platoonLabel(p.unit_id) || auth.unitName(p.unit_id)}`).includes(needle)))
  const unitOf = (p: Profile) => m.platoonLabel(p.unit_id) || auth.unitName(p.unit_id) || ''
  // Xếp theo TÊN (từ cuối) như danh sách quân số, trùng tên thì xét họ đệm.
  const given = (p: Profile) => { const w = p.full_name.trim().split(/\s+/); return `${w[w.length - 1] ?? ''} ${w.slice(0, -1).join(' ')}` }
  const byName = (a: Profile, b: Profile) => given(a).localeCompare(given(b), 'vi')
  if (sortBy.value === 'unit') list.sort((a, b) => unitOf(a).localeCompare(unitOf(b), 'vi') || byName(a, b))
  else if (sortBy.value === 'new') list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
  else list.sort(byName)
  return list
})
// Đếm theo đúng tập đang xem (đã lọc vai trò + tìm kiếm, chưa lọc trạng thái) ⇒ con số khớp với bảng.
// Phân trang (về trang 1 khi đổi bộ lọc / sắp xếp / đơn vị)
const { rows: pageRows, page, size: pageSize, total: pageTotal, pageCount } = usePaged(shown, { key: 'accounts' })
watch([q, fRole, fStatus, sortBy, filterUnit], () => { page.value = 1 })
const counted = computed(() => {
  const needle = fold(q.value.trim())
  return people.value.filter(p => (!fRole.value || p.role === fRole.value)
    && (!needle || fold(`${p.full_name} ${p.username} ${m.platoonLabel(p.unit_id) || auth.unitName(p.unit_id)}`).includes(needle)))
})
const counts = computed(() => ({ active: counted.value.filter(p => statusOf(p) === 'active').length, pending: counted.value.filter(p => statusOf(p) === 'pending').length, locked: counted.value.filter(p => statusOf(p) === 'locked').length }))
const filtered = computed(() => !!(q.value.trim() || fRole.value || fStatus.value))
function clearFilters() { q.value = ''; fRole.value = ''; fStatus.value = '' }
const roleTone: Record<string, string> = { admin: 'bg-primary/10 text-primary', company: 'bg-sky-500/10 text-sky-700 dark:text-sky-300', platoon: 'bg-violet-500/10 text-violet-700 dark:text-violet-300', student: 'bg-muted text-foreground' }
const initialsOf = (p: Profile) => { const w = (p.full_name || p.username).trim().split(/\s+/); return (w.length > 1 ? w[w.length - 2]![0]! + w[w.length - 1]![0]! : w[0]!.slice(0, 2)).toUpperCase() }
const scopeIds = computed(() => new Set(m.platoons.value.map(u => u.id)))
const canEdit = (p: Profile) => isAdmin.value
  || (isCompany.value && (p.role === 'student' || p.role === 'platoon') && scopeIds.value.has(p.unit_id ?? ''))
  || (role.value === 'platoon' && p.role === 'student')

// Hộp thoại tài khoản + mật khẩu (có trạng thái đang xử lý, nút sao chép, bấm đúp để sao chép)
const credential = useCredentialNotice()
async function resetPassword(p: Profile) {
  if (!(await dialog.confirm({ title: `Đặt lại mật khẩu cho ${p.full_name || p.username}?`, confirmText: 'Đặt lại' }))) return
  const out = await credential.show({ title: 'Đặt lại mật khẩu', who: p.full_name || p.username }, () => authFetch<{ username: string; password: string }>('/api/manage/users/update', { id: p.id, action: 'reset-password' }))
  if (out) void load()
}
async function toggleLock(p: Profile) {
  try { await authFetch('/api/manage/users/update', { id: p.id, disabled: !p.disabled }); push(p.disabled ? 'Đã mở khóa.' : 'Đã khóa.', 'ok'); await load() } catch (e) { push((e as Error).message, 'error') }
}

// Mật khẩu tạm của các tài khoản chưa đổi mật khẩu (xem lại / in phiếu / cấp lại)
const credOpen = ref(false)

// ---------------------------------------------------------------- thêm / sửa một tài khoản
const editOpen = ref(false)
const editing = ref<Profile | null>(null)
const form = ref({ full_name: '', username: '', password: '', role: 'student' as AppRole, unit_id: '' })
const roleOptions = computed(() => (isAdmin.value ? ['company', 'platoon', 'student', 'admin'] : isCompany.value ? ['student', 'platoon'] : ['student']).map(r => ({ value: r, label: ROLE_LABEL[r as AppRole] })))
const formUnits = computed(() => form.value.role === 'company'
  ? companies.value.map(u => ({ value: u.id, label: u.name }))
  : m.platoons.value.map(u => ({ value: u.id, label: m.platoonLabel(u.id) })))
watch(() => form.value.role, () => { if (!formUnits.value.some(u => u.value === form.value.unit_id)) form.value.unit_id = formUnits.value[0]?.value ?? '' })
function openCreate() {
  editing.value = null
  const defRole: AppRole = isAdmin.value && !filterPlatoon.value ? 'company' : 'student'
  const defUnit = defRole === 'company' ? (filterUnit.value.startsWith('c:') ? filterUnit.value.slice(2) : '') : filterPlatoon.value
  form.value = { full_name: '', username: '', password: '', role: defRole, unit_id: defUnit }
  if (!form.value.unit_id) form.value.unit_id = formUnits.value[0]?.value ?? ''
  editOpen.value = true
}
function openEdit(p: Profile) {
  editing.value = p
  form.value = { full_name: p.full_name, username: p.username, password: '', role: p.role, unit_id: p.unit_id ?? '' }
  editOpen.value = true
}
const busy = ref(false)
async function saveForm() {
  busy.value = true
  try {
    if (editing.value) {
      await authFetch('/api/manage/users/update', {
        id: editing.value.id, full_name: form.value.full_name,
        ...(wide.value ? { role: form.value.role, unit_id: form.value.role === 'admin' ? null : form.value.unit_id } : {}),
      })
      push('Đã lưu.', 'ok')
    } else {
      // Tên đăng nhập để trống → máy chủ tự tạo từ họ tên (thêm số nếu trùng).
      const out = await authFetch<{ username: string; password: string }>('/api/manage/users/create', { ...form.value, username: form.value.username.trim() ? normalizeUsername(form.value.username) : '' })
      editOpen.value = false
      void credential.show({ title: 'Đã tạo tài khoản', who: form.value.full_name }, out)
    }
    editOpen.value = false
    await load()
  } catch (e) { push((e as Error).message, 'error') } finally { busy.value = false }
}

// ---------------------------------------------------------------- nhập từ Excel
const importOpen = ref(false)
const importUnit = ref('')
const importRows = ref<AccountRow[]>([])
const importResult = ref<{ created: number; failed: number; results: { row: number; username: string; full_name: string; unit?: string; ok: boolean; password?: string; error?: string }[] } | null>(null)
const importTargets = computed(() => wide.value
  ? [{ value: '', label: 'Theo cột "Đơn vị" trong file' }, ...platoonList.value.map(u => ({ value: u.id, label: `Tất cả vào: ${unitLabel(u)}` }))]
  : [])
function openImport() {
  importRows.value = []; importResult.value = null
  importUnit.value = importTargets.value.find(u => u.value === filterPlatoon.value)?.value ?? importTargets.value[0]?.value ?? ''
  importOpen.value = true
}
/** Nhãn đơn vị duy nhất dùng trong file Excel: "Trung đội 1 · Đại đội 1". */
function unitLabel(u: Unit) { const c = auth.units.value.find(x => x.id === u.parent_id); return c ? `${u.name} · ${c.name}` : u.name }
const platoonList = computed(() => m.platoons.value)
async function downloadTemplate() {
  // Tiểu đoàn / đại đội: file có cột Đơn vị (thả xuống các trung đội thuộc quyền); trung đội: không cần.
  saveFile('mau-tai-khoan.xlsx', await accountTemplate(wide.value ? platoonList.value.map(unitLabel) : []))
}
/** Đơn vị của một dòng (khớp giống máy chủ) — để xem trước. */
function rowUnit(r: AccountRow): Unit | null {
  if (!wide.value) return auth.units.value.find(u => u.id === auth.profile.value?.unit_id) ?? null
  if (importUnit.value) return auth.units.value.find(u => u.id === importUnit.value) ?? null
  const raw = r.platoon.trim().toLowerCase()
  if (!raw) return null
  const hits = platoonList.value.filter(u => unitLabel(u).toLowerCase() === raw || u.name.toLowerCase() === raw)
  return hits.length === 1 ? hits[0]! : null
}
async function pickFile(e: Event) {
  const el = e.target as HTMLInputElement
  const f = el.files?.[0]; el.value = ''
  if (!f) return
  try { importRows.value = await readAccounts(f); importResult.value = null; if (!importRows.value.length) push('File không có dòng dữ liệu nào.', 'warn') } catch (err) { push((err as Error).message, 'error') }
}
const rowIssue = (r: AccountRow) => {
  if (!r.full_name || r.full_name.trim().length < 4) return 'Thiếu / quá ngắn họ tên'
  if (r.username && !USERNAME_RE.test(normalizeUsername(r.username))) return 'Tên đăng nhập không hợp lệ'
  if (r.username && importRows.value.filter(x => x.username && normalizeUsername(x.username) === normalizeUsername(r.username)).length > 1) return 'Trùng tên đăng nhập trong file'
  if (!rowUnit(r)) return r.platoon ? `Không tìm thấy đơn vị "${r.platoon}"` : 'Chưa chọn đơn vị'
  return ''
}
const validCount = computed(() => importRows.value.filter(r => !rowIssue(r)).length)
async function runImport() {
  busy.value = true
  try {
    importResult.value = await authFetch('/api/manage/users/import', { unit_id: importUnit.value, rows: importRows.value.filter(r => !rowIssue(r)).map(r => ({ full_name: r.full_name, platoon: r.platoon, username: r.username ? normalizeUsername(r.username) : '' })) })
    push(`Đã tạo ${importResult.value!.created} tài khoản. Đang tải file mật khẩu…`, 'ok')
    // Tự tải file kết quả ngay để không lỡ mất mật khẩu (vẫn xem lại được ở "Mật khẩu chưa đổi").
    if (importResult.value!.created) await downloadResult()
    await load()
  } catch (e) { push((e as Error).message, 'error') } finally { busy.value = false }
}
async function downloadResult() {
  if (!importResult.value) return
  const blob = await writeTable('Tài khoản đã cấp', [
    { header: 'STT', key: 'stt', width: 6 }, { header: 'Họ và tên', key: 'full_name', width: 28 }, { header: 'Đơn vị', key: 'unit', width: 18 },
    { header: 'Tên đăng nhập', key: 'username', width: 18 }, { header: 'Mật khẩu', key: 'password', width: 16 }, { header: 'Ghi chú', key: 'status', width: 40 },
  ], importResult.value.results.map((r, i) => ({ ...r, stt: i + 1, status: r.ok ? 'Lần đầu đăng nhập phải đổi mật khẩu' : 'LỖI: ' + r.error })), `Tài khoản Morse — cấp ngày ${new Date().toLocaleDateString('vi-VN')} — GIỮ KÍN`)
  saveFile(`tai-khoan-da-cap-${new Date().toISOString().slice(0, 10)}.xlsx`, blob)
}

// ---------------------------------------------------------------- đơn vị (tiểu đoàn: đại đội; đại đội: trung đội của mình)
const platoonsOf = (c: Unit) => auth.units.value.filter(u => u.kind === 'platoon' && u.parent_id === c.id)
/** Số tài khoản theo đơn vị (để hiện trên thẻ đơn vị). */
const memberCount = (ids: string[]) => people.value.filter(p => ids.includes(p.unit_id ?? '')).length
async function unitAction(body: Record<string, unknown>, ok: string): Promise<Unit | null> {
  try { const out = await authFetch<Unit>('/api/manage/units', body); await auth.reloadProfile(); if (ok) push(ok, 'ok'); return out ?? null } catch (e) { push((e as Error).message, 'error'); return null }
}
async function addCompany() {
  const name = (await dialog.prompt({ title: 'Thêm đại đội', inputLabel: 'Tên đại đội', placeholder: 'VD: Đại đội 1', confirmText: 'Thêm' }))?.trim()
  if (!name) return
  const made = await unitAction({ action: 'create', kind: 'company', name }, `Đã thêm ${name}.`)
  // Lập luôn trung đội cho đại đội vừa tạo — khỏi phải tìm nút
  if (made && await dialog.confirm({ title: `Thêm trung đội cho ${made.name} ngay?`, description: 'Có thể nhập nhiều trung đội một lần, cách nhau bằng dấu phẩy.', confirmText: 'Thêm trung đội', cancelText: 'Để sau' }))
    await addPlatoon(made)
}
/** Thêm một hoặc nhiều trung đội (tên cách nhau bằng dấu phẩy / chấm phẩy). */
async function addPlatoon(c: Unit) {
  const raw = await dialog.prompt({ title: `Thêm trung đội vào ${c.name}`, inputLabel: 'Tên trung đội — nhiều trung đội: cách nhau bằng dấu phẩy', placeholder: 'VD: Trung đội 1, Trung đội 2, Trung đội 3', confirmText: 'Thêm' })
  const names = [...new Set((raw || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean))]
  if (!names.length) return
  let ok = 0
  const failed: string[] = []
  for (const name of names) {
    try { await authFetch('/api/manage/units', { action: 'create', kind: 'platoon', name, parent_id: c.id }); ok++ } catch (e) { failed.push(`${name}: ${(e as Error).message}`) }
  }
  await auth.reloadProfile()
  if (ok) push(names.length === 1 ? `Đã thêm ${names[0]} vào ${c.name}.` : `Đã thêm ${ok} trung đội vào ${c.name}.`, 'ok')
  if (failed.length) push(failed.join('\n'), 'error', { title: `${failed.length} trung đội chưa thêm được` })
}
async function renameUnit(u: Unit) {
  const name = await dialog.prompt({ title: 'Đổi tên đơn vị', inputLabel: 'Tên mới', defaultValue: u.name, confirmText: 'Lưu' })
  if (name?.trim() && name.trim() !== u.name) await unitAction({ action: 'rename', id: u.id, name }, 'Đã đổi tên.')
}
async function deleteUnit(u: Unit) {
  if (await dialog.confirm({ title: `Xóa ${u.name}?`, description: 'Chỉ xóa được đơn vị không còn trung đội và tài khoản.', confirmText: 'Xóa', destructive: true }))
    await unitAction({ action: 'delete', id: u.id }, 'Đã xóa.')
}
</script>

<template>
  <ManageShell :title="isAdmin ? 'Đại đội và cán bộ' : isCompany ? 'Đơn vị và tài khoản' : 'Tài khoản học viên'">
    <template #actions>
      <Button size="sm" variant="outline" @click="credOpen = true"><KeySquare />Mật khẩu chưa đổi</Button>
      <Button size="sm" variant="outline" @click="openImport"><FileSpreadsheet />Nhập từ Excel</Button>
      <Button size="sm" @click="openCreate"><UserPlus />Thêm tài khoản</Button>
    </template>

    <!-- Tiểu đoàn: các đại đội -->
    <Card v-if="isAdmin">
      <CardHeader class="flex-row flex-wrap items-center justify-between gap-3">
        <div><CardTitle class="flex items-center gap-2"><Building2 class="size-5" />Các đại đội</CardTitle><CardDescription>Tiểu đoàn lập đại đội, trung đội và cấp tài khoản cán bộ. Đại đội cũng tự lập được trung đội của mình.</CardDescription></div>
        <Button size="sm" variant="outline" @click="addCompany"><Plus />Đại đội</Button>
      </CardHeader>
      <CardContent class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <div v-for="c in companies" :key="c.id" class="group flex flex-col gap-2 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40">
          <div class="flex items-start justify-between gap-2">
            <button type="button" class="min-w-0 text-left" title="Xem tài khoản của đại đội" @click="filterUnit = `c:${c.id}`; fRole = ''">
              <div class="truncate font-semibold">{{ c.name }}</div>
              <div class="mt-0.5 text-xs text-muted-foreground">{{ platoonsOf(c).length }} trung đội</div>
            </button>
            <span class="flex shrink-0 gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
              <Button size="icon-sm" variant="ghost" title="Đổi tên" aria-label="Đổi tên" @click="renameUnit(c)"><Pencil /></Button>
              <Button size="icon-sm" variant="ghost" title="Xóa" aria-label="Xóa" @click="deleteUnit(c)"><Trash2 /></Button>
            </span>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <span v-for="p in platoonsOf(c)" :key="p.id" class="group/pl inline-flex items-center gap-0.5 rounded-md bg-muted py-0.5 pl-2 pr-0.5 text-xs">
              {{ p.name }}
              <button type="button" class="grid size-5 place-items-center rounded text-muted-foreground opacity-50 transition-opacity hover:bg-card hover:text-foreground group-hover/pl:opacity-100" :aria-label="`Đổi tên ${p.name}`" title="Đổi tên" @click="renameUnit(p)"><Pencil class="size-3" /></button>
              <button type="button" class="grid size-5 place-items-center rounded text-muted-foreground opacity-50 transition-opacity hover:bg-card hover:text-destructive group-hover/pl:opacity-100" :aria-label="`Xóa ${p.name}`" title="Xóa" @click="deleteUnit(p)"><Trash2 class="size-3" /></button>
            </span>
            <span v-if="!platoonsOf(c).length" class="text-xs text-muted-foreground">Chưa có trung đội.</span>
          </div>
          <Button size="sm" variant="outline" class="mt-auto self-start" :aria-label="`Thêm trung đội vào ${c.name}`" @click="addPlatoon(c)"><Plus />Trung đội</Button>
        </div>
        <p v-if="!companies.length" class="text-sm text-muted-foreground">Chưa có đại đội. Bắt đầu bằng nút "Đại đội".</p>
      </CardContent>
    </Card>

    <!-- Đại đội: các trung đội của mình -->
    <Card v-else-if="isCompany && myCompany">
      <CardHeader class="flex-row flex-wrap items-center justify-between gap-3">
        <div><CardTitle class="flex items-center gap-2"><Building2 class="size-5" />Trung đội của {{ myCompany.name }}</CardTitle><CardDescription>Đại đội lập trung đội, cấp tài khoản cán bộ trung đội và học viên.</CardDescription></div>
        <Button size="sm" variant="outline" @click="addPlatoon(myCompany)"><Plus />Trung đội</Button>
      </CardHeader>
      <CardContent class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div v-for="p in platoonsOf(myCompany)" :key="p.id" class="group flex items-start justify-between gap-2 rounded-xl border bg-card p-4 transition-colors hover:border-primary/40" :class="filterUnit === p.id ? 'border-primary/50 bg-primary/5' : ''">
          <button type="button" class="min-w-0 text-left" title="Xem tài khoản của trung đội" @click="filterUnit = filterUnit === p.id ? '' : p.id">
            <div class="truncate font-semibold">{{ p.name }}</div>
            <div class="mt-0.5 text-xs text-muted-foreground">{{ pending ? '…' : memberCount([p.id]) }} tài khoản</div>
          </button>
          <span class="flex shrink-0 gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
            <Button size="icon-sm" variant="ghost" title="Đổi tên" aria-label="Đổi tên" @click="renameUnit(p)"><Pencil /></Button>
            <Button size="icon-sm" variant="ghost" title="Xóa" aria-label="Xóa" @click="deleteUnit(p)"><Trash2 /></Button>
          </span>
        </div>
        <p v-if="!platoonsOf(myCompany).length" class="text-sm text-muted-foreground">Chưa có trung đội. Bấm "Trung đội" để lập.</p>
      </CardContent>
    </Card>

    <Card class="table-card">
      <CardHeader class="gap-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Danh sách tài khoản</CardTitle>
            <CardDescription>
              <template v-if="pending">Đang tải…</template>
              <template v-else>{{ filtered ? `${shown.length} / ${people.length}` : people.length }} tài khoản</template>
            </CardDescription>
          </div>
          <!-- Đếm nhanh theo trạng thái, bấm để lọc -->
          <div v-if="!pending && people.length" class="flex flex-wrap gap-1.5 text-xs">
            <button v-for="c in [
              { v: 'active', label: 'Hoạt động', n: counts.active, cls: 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300' },
              { v: 'pending', label: 'Chưa đổi mật khẩu', n: counts.pending, cls: 'border-amber-500/40 text-amber-700 dark:text-amber-300' },
              { v: 'locked', label: 'Đã khóa', n: counts.locked, cls: 'border-red-500/40 text-red-700 dark:text-red-300' },
            ]" :key="c.v" type="button" class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium transition-colors"
              :class="[c.cls, fStatus === c.v ? 'bg-current/10 ring-1 ring-current' : 'bg-card hover:bg-muted']" @click="fStatus = fStatus === c.v ? '' : c.v">
              {{ c.label }}<b class="font-mono">{{ c.n }}</b>
            </button>
          </div>
        </div>
        <div class="filter-bar">
          <div class="filter-search relative w-64 max-w-full">
            <Search class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input v-model="q" placeholder="Tìm họ tên, tên đăng nhập…" class="pl-9" />
          </div>
          <Select v-if="unitOptions.length > 1" v-model="filterUnit" :options="unitOptions" class="w-56" />
          <Select v-if="roleFilterOptions.length > 2" v-model="fRole" :options="roleFilterOptions" class="w-44" />
          <Select v-model="fStatus" :options="statusOptions" class="w-44" />
          <Select v-model="sortBy" :options="sortOptions" class="w-40" />
          <Button v-if="filtered" size="sm" variant="ghost" @click="clearFilters"><X />Xóa lọc</Button>
        </div>
      </CardHeader>
      <div class="table-scroll">
        <table class="data-table min-w-[760px]">
          <thead><tr><th>Họ và tên</th><th>Tên đăng nhập</th><th>Vai trò</th><th>Đơn vị</th><th>Trạng thái</th><th class="text-right">Thao tác</th></tr></thead>
          <tbody>
            <TableSkeleton v-if="pending" :cols="6" />
            <template v-else>
              <tr v-for="p in pageRows" :key="p.id" :class="p.disabled ? 'opacity-60' : ''">
                <td>
                  <div class="flex items-center gap-3">
                    <span class="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{{ initialsOf(p) }}</span>
                    <div class="min-w-0 truncate font-semibold">{{ p.full_name || p.username }}</div>
                  </div>
                </td>
                <td class="font-mono text-[13px]">{{ p.username }}</td>
                <td><span class="inline-flex rounded-md px-2 py-0.5 text-xs font-medium" :class="roleTone[p.role]">{{ ROLE_LABEL[p.role] }}</span></td>
                <td>{{ m.platoonLabel(p.unit_id) || auth.unitName(p.unit_id) || '—' }}</td>
                <td><Badge v-if="p.disabled" variant="destructive">Đã khóa</Badge><button v-else-if="p.must_change_password && canEdit(p)" type="button" class="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 hover:bg-amber-500/20 dark:text-amber-300" title="Xem mật khẩu tạm" @click="credOpen = true"><KeySquare class="size-3.5" />Chưa đổi mật khẩu</button><Badge v-else-if="p.must_change_password" variant="outline">Chưa đổi mật khẩu</Badge><Badge v-else variant="success">Hoạt động</Badge></td>
                <td class="text-right">
                  <span v-if="canEdit(p)" class="inline-flex gap-0.5">
                    <Button size="sm" variant="ghost" title="Sửa" @click="openEdit(p)"><Pencil /></Button>
                    <Button size="sm" variant="ghost" title="Đặt lại mật khẩu" @click="resetPassword(p)"><KeyRound /></Button>
                    <Button size="sm" variant="ghost" :title="p.disabled ? 'Mở khóa' : 'Khóa'" @click="toggleLock(p)"><component :is="p.disabled ? LockOpen : Lock" /></Button>
                  </span>
                </td>
              </tr>
              <tr v-if="!shown.length" class="empty"><td colspan="6"><template v-if="people.length">Không có tài khoản nào khớp bộ lọc. <button type="button" class="font-medium text-primary hover:underline" @click="clearFilters">Xóa lọc</button></template><template v-else>Chưa có tài khoản. Bấm "Thêm tài khoản" hoặc "Nhập từ Excel".</template></td></tr>
            </template>
          </tbody>
        </table>
      </div>
      <TablePager v-model:page="page" v-model:size="pageSize" :total="pageTotal" :page-count="pageCount" unit="tài khoản" />
    </Card>

    <!-- Thêm / sửa -->
    <Dialog v-model:open="editOpen" :title="editing ? 'Sửa tài khoản' : 'Thêm tài khoản'">
      <form class="flex flex-col gap-4" @submit.prevent="saveForm">
        <Field label="Họ và tên"><Input v-model="form.full_name" required maxlength="80" /></Field>
        <Field v-if="!editing" label="Tên đăng nhập (tùy chọn)" :hint="form.username ? (normalizeUsername(form.username) !== form.username ? `Sẽ lưu là: ${normalizeUsername(form.username)}` : 'Chữ thường không dấu, số, dấu chấm/gạch.') : `Để trống: tự tạo từ họ tên${form.full_name.trim() ? ` (VD: ${usernameFromName(form.full_name)})` : ''}, thêm số nếu trùng.`"><Input v-model="form.username" autocapitalize="none" :placeholder="form.full_name.trim() ? usernameFromName(form.full_name) : 'tự tạo'" /></Field>
        <Field v-if="!editing" label="Mật khẩu (tùy chọn)" hint="Để trống: hệ thống tự tạo. Người dùng phải đổi ở lần đăng nhập đầu."><Input v-model="form.password" autocomplete="off" placeholder="tự tạo" /></Field>
        <Field v-if="roleOptions.length > 1" label="Vai trò"><Segmented v-model="form.role" :options="roleOptions" /></Field>
        <Field v-if="wide && form.role !== 'admin'" :label="form.role === 'company' ? 'Đại đội' : 'Trung đội'"><Select v-model="form.unit_id" :options="formUnits" /></Field>
        <div class="flex justify-end gap-2"><Button type="button" variant="outline" @click="editOpen = false">Hủy</Button><Button type="submit" :disabled="busy">{{ editing ? 'Lưu' : 'Tạo tài khoản' }}</Button></div>
      </form>
    </Dialog>

    <ManageCredentials v-model:open="credOpen" :unit-options="unitOptions" :default-unit="filterUnit" @changed="load" />

    <!-- Nhập Excel -->
    <Dialog v-model:open="importOpen" title="Nhập tài khoản từ Excel" description="Tải file mẫu, điền danh sách, rồi chọn file để xem trước trước khi tạo.">
      <div class="flex flex-col gap-4">
        <div class="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" @click="downloadTemplate"><Download />Tải file mẫu</Button>
          <label class="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground"><Upload class="size-4" />Chọn file .xlsx<input type="file" hidden accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" @change="pickFile" /></label>
        </div>
        <p class="m-0 rounded-lg bg-muted/60 p-3 text-xs leading-5 text-muted-foreground">File mẫu chỉ cần điền <b class="text-foreground">họ và tên</b>{{ wide ? ' và chọn đơn vị' : '' }}. <b class="text-foreground">Tên đăng nhập và mật khẩu được tạo tự động</b> (Nguyễn Văn An → annv), có trong file kết quả tải về sau khi tạo.</p>
        <Field v-if="wide" label="Đơn vị" hint="Mặc định lấy theo cột Đơn vị của từng dòng; hoặc chọn một trung đội để đưa tất cả vào."><Select v-model="importUnit" :options="importTargets" /></Field>
        <p v-else class="text-sm text-muted-foreground">Tất cả tài khoản sẽ thuộc <b>{{ auth.unitName(auth.profile.value?.unit_id) }}</b>.</p>

        <template v-if="importRows.length && !importResult">
          <div class="max-h-64 overflow-auto rounded-lg border">
            <table class="data-table text-xs">
              <thead class="sticky top-0"><tr><th>Họ và tên</th><th>Đơn vị</th><th>Tên đăng nhập</th><th>Kiểm tra</th></tr></thead>
              <tbody><tr v-for="(r, i) in importRows" :key="i"><td>{{ r.full_name }}</td><td>{{ rowUnit(r) ? unitLabel(rowUnit(r)!) : (r.platoon || '—') }}</td><td class="font-mono">{{ r.username ? normalizeUsername(r.username) : usernameFromName(r.full_name) + '…' }}</td><td :class="rowIssue(r) ? 'text-destructive' : 'text-emerald-600'">{{ rowIssue(r) || '✓ Hợp lệ' }}</td></tr></tbody>
            </table>
          </div>
          <div class="flex items-center justify-between gap-2 text-sm"><span>{{ validCount }}/{{ importRows.length }} dòng hợp lệ (dòng lỗi sẽ bị bỏ qua)</span><Button :disabled="busy || !validCount" @click="runImport">{{ busy ? 'Đang tạo…' : `Tạo ${validCount} tài khoản` }}</Button></div>
        </template>

        <template v-if="importResult">
          <p class="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">Đã tạo <b>{{ importResult.created }}</b> tài khoản<template v-if="importResult.failed">, <b class="text-destructive">{{ importResult.failed }}</b> dòng lỗi</template>. File tên đăng nhập + mật khẩu đã được tải về. Lỡ mất file? Mở <button type="button" class="font-semibold text-primary hover:underline" @click="importOpen = false; credOpen = true">Mật khẩu chưa đổi</button> để xem lại hoặc in phiếu phát.</p>
          <div v-if="importResult.failed" class="max-h-40 overflow-auto text-xs text-destructive"><div v-for="r in importResult.results.filter(x => !x.ok)" :key="r.row">Dòng {{ r.row }} ({{ r.username }}): {{ r.error }}</div></div>
          <Button @click="downloadResult"><Download />Tải file tài khoản đã cấp</Button>
        </template>
      </div>
    </Dialog>
  </ManageShell>
</template>
