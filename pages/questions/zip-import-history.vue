<template>
  <div class="zip-history">
    <div class="page-head">
      <div>
        <h1>ZIP Question Import History</h1>
        <p>Find previous ZIP uploads, continue unfinished batches and monitor background imports.</p>
      </div>
      <div class="head-actions">
        <v-btn outlined :loading="loading" :disabled="cancelling" @click="load()">
          <v-icon left small>
            mdi-refresh
          </v-icon> Refresh
        </v-btn>
        <v-btn depressed color="primary" to="/questions/bulk-zip-upload">
          <v-icon left small>
            mdi-plus
          </v-icon> New ZIP import
        </v-btn>
      </div>
    </div>

    <div class="stats">
      <div v-for="tile in tiles" :key="tile.label" class="stat">
        <span class="stat-icon"><v-icon :color="tile.color">{{ tile.icon }}</v-icon></span>
        <div>
          <div class="stat-value">
            {{ tile.value }}
          </div><div class="muted">
            {{ tile.label }}
          </div>
        </div>
      </div>
    </div>

    <v-alert v-if="errorMessage" type="error" text dismissible @input="errorMessage = ''">
      {{ errorMessage }}
    </v-alert>

    <v-card flat class="panel">
      <div class="toolbar">
        <v-text-field
          v-model="search"
          dense
          outlined
          hide-details
          clearable
          prepend-inner-icon="mdi-magnify"
          label="Search ZIP filename"
          class="search-field"
        />
        <v-select
          v-model="status"
          :items="statusOptions"
          outlined
          dense
          hide-details
          label="Status"
          class="filter-field"
        />
        <v-select
          v-model="perPage"
          :items="[10, 20, 50]"
          outlined
          dense
          hide-details
          label="Per page"
          class="page-field"
        />
      </div>
      <v-progress-linear v-if="loading" indeterminate color="primary" />
      <div v-if="!rows.length && !loading" class="empty">
        <v-icon color="grey" size="48">
          mdi-folder-zip-outline
        </v-icon>
        <h3>No ZIP import batches found</h3>
        <p>{{ search || status ? 'Try a different filename or status.' : 'Upload a ZIP package to start importing questions.' }}</p>
        <v-btn v-if="!search && !status" depressed color="primary" to="/questions/bulk-zip-upload">
          Upload ZIP
        </v-btn>
        <v-btn v-else text color="primary" @click="clearFilters">
          Clear filters
        </v-btn>
      </div>
      <v-simple-table v-else class="history-table">
        <template #default>
          <thead>
            <tr>
              <th>Package / quiz</th><th>Scope</th><th>Questions</th><th>Progress</th><th>Status</th><th>Uploaded</th><th class="text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.id">
              <td class="file-col">
                <div class="file-title">
                  {{ title(row) }}
                </div>
                <div class="muted file-name">
                  {{ row.original_filename }}
                </div>
                <div class="muted">
                  #{{ row.id }} · {{ formatSize(row.file_size) }}<span v-if="row.manual_quiz_id"> · Quiz #{{ row.manual_quiz_id }}</span>
                </div>
              </td>
              <td>
                <div>{{ category(row) }}</div>
                <div class="muted">
                  {{ medium(row) }}
                </div>
                <div v-if="!row.scope_key" class="muted">
                  Not configured
                </div>
              </td>
              <td class="count-col">
                <div><strong>{{ count(row.total_questions) }}</strong> total</div>
                <div class="muted">
                  {{ count(row.valid_questions) }} valid · {{ count(row.reviewed_questions) }} reviewed
                </div>
                <div v-if="row.invalid_questions || row.duplicate_questions" class="text-error">
                  {{ count(row.invalid_questions) }} invalid · {{ count(row.duplicate_questions) }} duplicates
                </div>
              </td>
              <td class="progress-col">
                <div class="progress-label">
                  <strong>{{ progress(row) }}%</strong><span v-if="isProcessing(row.status)" class="muted">Processing</span>
                </div>
                <v-progress-linear rounded height="7" :value="progress(row)" :color="statusColor(row.status)" />
                <div v-if="row.status === 'completed'" class="muted mt-1">
                  {{ count(row.imported_questions) }} saved · {{ count(row.uploaded_images) }} images
                </div>
                <div v-else-if="row.error_message" class="text-error mt-1 error-text" :title="row.error_message">
                  {{ row.error_message }}
                </div>
              </td>
              <td>
                <v-chip small dark :color="statusColor(row.status)">
                  {{ prettyStatus(row.status) }}
                </v-chip>
                <div
                  v-if="row.status === 'completed' && row.manual_quiz"
                  class="muted mt-1"
                >
                  {{ row.manual_quiz.is_active ? 'Active quiz' : 'Inactive quiz' }}
                </div>
              </td>
              <td class="date-col">
                <div>{{ formatDate(row.created_at) }}</div><div v-if="row.creator" class="muted">
                  {{ row.creator.name }}
                </div>
              </td>
              <td>
                <div class="row-actions">
                  <v-btn small outlined color="primary" :to="batchRoute(row)">
                    <v-icon left small>
                      {{ row.can_edit ? 'mdi-pencil-outline' : 'mdi-eye-outline' }}
                    </v-icon>{{ row.can_edit ? 'Continue' : 'View' }}
                  </v-btn>
                  <v-btn
                    v-if="row.can_cancel"
                    icon
                    small
                    color="error"
                    :disabled="cancelling"
                    :aria-label="'Cancel batch ' + row.id"
                    @click="askCancel(row)"
                  >
                    <v-icon small>
                      mdi-close-circle-outline
                    </v-icon>
                  </v-btn>
                </div>
              </td>
            </tr>
          </tbody>
        </template>
      </v-simple-table>
      <div class="footer">
        <span class="muted">{{ meta.total }} {{ meta.total === 1 ? 'batch' : 'batches' }} · Times shown in Sri Lanka time</span>
        <v-pagination v-if="meta.last_page > 1" :value="page" :length="meta.last_page" :total-visible="7" @input="changePage" />
      </div>
    </v-card>

    <v-dialog v-model="cancelDialog" max-width="470" :persistent="cancelling">
      <v-card>
        <v-card-title>Cancel ZIP import?</v-card-title>
        <v-card-text v-if="cancelTarget">
          Batch #{{ cancelTarget.id }} — {{ cancelTarget.original_filename }} will be cancelled. Its local ZIP and extracted files will be removed, but its history record will remain. This cannot be undone.
        </v-card-text>
        <v-card-actions>
          <v-spacer /><v-btn text :disabled="cancelling" @click="cancelDialog = false">
            Back
          </v-btn><v-btn depressed color="error" :loading="cancelling" @click="cancelBatch">
            Cancel batch
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <v-snackbar v-model="snack.show" bottom right :timeout="5000" :color="snack.color">
      {{ snack.text }}
    </v-snackbar>
  </div>
</template>

<script>
const BASE = '/admin/question-zip-imports'
const initialMeta = () => ({ current_page: 1, last_page: 1, per_page: 20, total: 0 })
const initialStats = () => ({ total: 0, pending: 0, validating: 0, review_required: 0, ready: 0, queued: 0, importing: 0, completed: 0, failed: 0, cancelled: 0 })

export default {
  middleware: 'auth',
  data () {
    return {
      rows: [],
      meta: initialMeta(),
      statistics: initialStats(),
      search: '',
      status: '',
      page: 1,
      perPage: 20,
      loading: false,
      cancelling: false,
      cancelDialog: false,
      cancelTarget: null,
      requestId: 0,
      filterTimer: null,
      pollTimer: null,
      disposed: false,
      errorMessage: '',
      snack: { show: false, text: '', color: 'success' },
      statusOptions: [
        { text: 'All statuses', value: '' },
        { text: 'Pending', value: 'pending' },
        { text: 'Validating', value: 'validating' },
        { text: 'Review required', value: 'review_required' },
        { text: 'Ready', value: 'ready' },
        { text: 'Queued', value: 'queued' },
        { text: 'Importing', value: 'importing' },
        { text: 'Completed', value: 'completed' },
        { text: 'Failed', value: 'failed' },
        { text: 'Cancelled', value: 'cancelled' }
      ]
    }
  },
  computed: {
    tiles () {
      const s = this.statistics
      return [
        { label: 'Total batches', value: this.count(s.total), color: 'primary', icon: 'mdi-folder-zip-outline' },
        { label: 'Awaiting action', value: this.count(s.pending) + this.count(s.validating) + this.count(s.review_required) + this.count(s.ready), color: 'warning', icon: 'mdi-clipboard-clock-outline' },
        { label: 'In queue / importing', value: this.count(s.queued) + this.count(s.importing), color: 'info', icon: 'mdi-progress-clock' },
        { label: 'Completed', value: this.count(s.completed), color: 'success', icon: 'mdi-check-circle-outline' },
        { label: 'Failed', value: this.count(s.failed), color: 'error', icon: 'mdi-alert-circle-outline' },
        { label: 'Cancelled', value: this.count(s.cancelled), color: 'grey', icon: 'mdi-close-circle-outline' }
      ]
    }
  },
  watch: {
    search () { this.filterChanged(350) },
    status () { this.filterChanged(0) },
    perPage () { this.filterChanged(0) }
  },
  mounted () { this.load() },
  beforeDestroy () {
    this.disposed = true
    this.requestId++
    this.stopPolling()
    if (this.filterTimer) { clearTimeout(this.filterTimer) }
  },
  methods: {
    count (n) { return Math.max(0, Number(n) || 0) },
    prettyStatus (s) { return String(s || 'unknown').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) },
    statusColor (s) { return ({ completed: 'success', ready: 'success', failed: 'error', cancelled: 'grey', importing: 'primary', queued: 'info', review_required: 'warning', validating: 'info' })[s] || 'grey' },
    isProcessing (s) { return ['queued', 'importing', 'validating'].includes(s) },
    title (row) { return (row.manual_quiz || {}).title || (row.quiz_configuration || {}).title || (row.metadata || {}).title || row.original_filename },
    category (row) {
      const c = (row.quiz_configuration || {}).category || (row.metadata || {}).category
      return c === 'government' ? 'Government Exam' : c === 'school' ? 'School' : '—'
    },
    medium (row) {
      const m = (row.quiz_configuration || {}).medium || (row.metadata || {}).medium
      return ({ si: 'Sinhala', en: 'English', ta: 'Tamil' })[m] || '—'
    },
    progress (row) { return Math.min(100, this.count(row.progress && row.progress.percentage != null ? row.progress.percentage : row.import_progress)) },
    formatSize (n) { const b = this.count(n); return b >= 1048576 ? (b / 1048576).toFixed(2) + ' MB' : b >= 1024 ? (b / 1024).toFixed(1) + ' KB' : b + ' B' },
    formatDate (value) {
      if (!value) { return '—' }
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) { return '—' }
      return date.toLocaleString('en-LK', { timeZone: 'Asia/Colombo', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    },
    batchRoute (row) { return { path: '/questions/bulk-zip-upload', query: { batch_id: String(row.id) } } },
    notify (text, color = 'success') { this.snack = { show: true, text, color } },
    handleError (error, fallback) {
      const response = error && error.response
      const data = response && response.data
      const messages = data && data.errors ? Object.values(data.errors).reduce((all, x) => all.concat(x), []).join(' ') : ''
      this.errorMessage = messages || (data && typeof data.message === 'string' && data.message) || (response && response.status === 429 ? 'Too many requests. Please wait and retry.' : fallback)
      this.notify(this.errorMessage, 'error')
    },
    filterChanged (delay) {
      if (this.filterTimer) { clearTimeout(this.filterTimer) }
      this.stopPolling()
      this.requestId++
      this.page = 1
      this.loading = true
      this.filterTimer = setTimeout(() => { this.filterTimer = null; this.load() }, delay)
    },
    clearFilters () { this.search = ''; this.status = '' },
    changePage (page) { this.page = page; this.load() },
    stopPolling () { if (this.pollTimer) { clearTimeout(this.pollTimer) } this.pollTimer = null },
    schedulePoll () {
      this.stopPolling()
      if (!this.disposed && !this.filterTimer && this.rows.some(row => this.isProcessing(row.status))) {
        this.pollTimer = setTimeout(() => {
          if (this.cancelling) { return this.schedulePoll() }
          this.load(true)
        }, 5000)
      }
    },
    async load (silent = false) {
      if (this.disposed) { return }
      if (this.filterTimer) { clearTimeout(this.filterTimer); this.filterTimer = null }
      this.stopPolling()
      const id = ++this.requestId
      if (!silent) { this.loading = true; this.errorMessage = '' }
      const params = { page: this.page, per_page: this.perPage }
      if (String(this.search || '').trim()) { params.search = this.search.trim() }
      if (this.status) { params.status = this.status }
      try {
        const response = await this.$axios.$get(BASE, { params })
        if (id !== this.requestId || this.disposed) { return }
        if (!response || !Array.isArray(response.data) || !response.meta || !response.statistics) { throw new Error('Invalid import history response.') }
        this.rows = response.data
        this.meta = { ...initialMeta(), ...response.meta }
        this.statistics = { ...initialStats(), ...response.statistics }
        const last = Math.max(1, Number(this.meta.last_page) || 1)
        if (this.page > last) { this.page = last; return this.load(silent) }
        this.page = Number(this.meta.current_page) || 1
        this.errorMessage = ''
      } catch (error) {
        if (id === this.requestId && !this.disposed && !silent) { this.handleError(error, 'Unable to load ZIP import history.') }
      } finally {
        if (id === this.requestId && !this.disposed) { this.loading = false; this.schedulePoll() }
      }
    },
    askCancel (row) {
      if (!row.can_cancel || this.cancelling) { return }
      this.cancelTarget = row
      this.cancelDialog = true
    },
    async cancelBatch () {
      if (!this.cancelTarget || this.cancelling) { return }
      const id = this.cancelTarget.id
      this.cancelling = true
      this.stopPolling()
      try {
        const response = await this.$axios.$post(BASE + '/' + encodeURIComponent(id) + '/cancel', {})
        this.cancelDialog = false
        this.notify(response && response.cleanup_completed === false ? 'Batch cancelled, but file cleanup requires attention.' : 'Batch cancelled.', response && response.cleanup_completed === false ? 'warning' : 'success')
      } catch (error) {
        this.handleError(error, 'Unable to cancel the batch. Refresh its status before retrying.')
      } finally {
        this.cancelling = false
        if (!this.disposed) { await this.load() }
      }
    }
  }
}
</script>

<style scoped>
.zip-history{
  --surface:#fff;--soft:#f4f6fb;--line:#dde3ee;--ink:#172136;--dim:#5b677c;--bad:#c03939;
  --accent:var(--v-primary-base,#2f5fd0);
  max-width:1360px;margin:0 auto;padding:16px 8px 40px;color:var(--ink)
}
.theme--dark .zip-history{--surface:#1a2130;--soft:#222b3d;--line:#323d54;--ink:#e8edf7;--dim:#a3afc5;--bad:#ff8f8f}
.page-head{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px;margin-bottom:24px}
.page-head h1{font-size:clamp(24px,3vw,32px);font-weight:750;letter-spacing:-.5px;line-height:1.2;margin:0}
.page-head p{margin:6px 0 0;color:var(--dim)}
.head-actions,.row-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.row-actions{justify-content:flex-end;flex-wrap:nowrap}

.stats{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:1px;margin-bottom:20px;background:var(--line);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.stat{display:flex;align-items:center;gap:10px;background:var(--surface);padding:16px 14px;min-width:0}
.stat-icon{display:grid;place-items:center;flex:none;width:38px;height:38px;background:var(--soft);border-radius:10px}
.stat-value{font-size:24px;font-weight:750;line-height:1.2;font-variant-numeric:tabular-nums}
.muted{font-size:12px;color:var(--dim);line-height:1.55}

.panel{background:var(--surface)!important;color:var(--ink)!important;border:1px solid var(--line);border-radius:14px!important;overflow:hidden}
.toolbar{display:flex;gap:12px;flex-wrap:wrap;align-items:center;padding:16px}
.search-field{flex:1 1 280px;max-width:440px}.filter-field{flex:0 1 205px}.page-field{flex:0 1 110px}
.history-table,.history-table ::v-deep table{background:transparent!important;color:var(--ink)!important}
.history-table ::v-deep th{white-space:nowrap;background:var(--soft);color:var(--dim)!important;font-size:12px!important;font-weight:700!important;border-bottom:1px solid var(--line)!important}
.history-table ::v-deep td{padding-top:14px!important;padding-bottom:14px!important;border-bottom:1px solid var(--line)!important;vertical-align:middle}
.history-table ::v-deep tbody tr:hover{background:var(--soft)!important}
.file-col{min-width:220px;max-width:300px}
.file-title{font-weight:700;line-height:1.4}
.file-title,.file-name{overflow-wrap:anywhere}
.count-col,.progress-col{min-width:145px}.progress-col{max-width:190px}.date-col{min-width:140px}
.progress-label{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
.text-error{color:var(--bad);font-size:12px}
.error-text{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 16px;border-top:1px solid var(--line)}
.empty{text-align:center;padding:56px 16px}.empty h3{margin:12px 0 4px}.empty p{color:var(--dim)}

@media(max-width:1150px){.stats{grid-template-columns:repeat(3,minmax(0,1fr))}}

/* Phones: each table row becomes a card */
@media(max-width:700px){
  .zip-history{padding:4px 0 24px}
  .stats{grid-template-columns:repeat(2,minmax(0,1fr))}
  .stat{padding:10px}.stat-value{font-size:20px}
  .search-field{max-width:none;flex-basis:100%}.filter-field,.page-field{flex:1 1 110px}
  .history-table ::v-deep thead{display:none}
  .history-table ::v-deep table,.history-table ::v-deep tbody,.history-table ::v-deep tr,.history-table ::v-deep td{display:block;width:100%}
  .history-table ::v-deep tr{padding:12px 0;border-bottom:8px solid var(--soft)}
  .history-table ::v-deep td{height:auto!important;max-width:none;padding:6px 16px!important;border:0!important}
  .history-table ::v-deep td:nth-child(n+2):nth-child(-n+6)::before{display:block;font-size:11px;font-weight:700;color:var(--dim)}
  .history-table ::v-deep td:nth-child(2)::before{content:"Scope"}
  .history-table ::v-deep td:nth-child(3)::before{content:"Questions"}
  .history-table ::v-deep td:nth-child(4)::before{content:"Progress"}
  .history-table ::v-deep td:nth-child(5)::before{content:"Status"}
  .history-table ::v-deep td:nth-child(6)::before{content:"Uploaded"}
  .row-actions{justify-content:flex-start}
}
</style>
