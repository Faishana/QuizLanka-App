<template>
  <div class="lesson-import-page">
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-5">
      <div>
        <h1 class="page-title">
          Bulk lesson upload
        </h1>
        <p class="page-subtitle">
          Add many lessons at once from a spreadsheet. Every row is checked first, and nothing is saved until you confirm.
        </p>
      </div>

      <v-btn outlined class="ghost-btn" @click="$router.push('/lessons')">
        <v-icon left size="18">
          mdi-arrow-left
        </v-icon>
        Back to lessons
      </v-btn>
    </div>

    <!-- ============ STEPS ============ -->
    <ol class="steps mb-6" aria-label="Import progress">
      <li
        v-for="(label, index) in steps"
        :key="label"
        class="step"
        :class="{ active: step === index + 1, done: step > index + 1 }"
        :aria-current="step === index + 1 ? 'step' : null"
      >
        <span class="step-dot">
          <v-icon v-if="step > index + 1" size="14">mdi-check</v-icon>
          <template v-else>{{ index + 1 }}</template>
        </span>
        <span class="step-label">{{ label }}</span>
      </li>
    </ol>

    <!-- ============ 1. UPLOAD ============ -->
    <v-card class="panel-card mb-5" flat>
      <div class="card-head">
        <span class="card-icon tone-green">
          <v-icon size="20">mdi-file-excel-outline</v-icon>
        </span>
        <div>
          <div class="card-title">
            Choose your file
          </div>
          <div class="card-sub">
            Excel (.xlsx, .xls) or CSV. Each row is one lesson.
          </div>
        </div>
      </div>

      <v-card-text class="pt-0">
        <!-- Selected file -->
        <div v-if="file" class="file-chip">
          <span class="file-icon">
            <v-icon size="22">mdi-file-excel-outline</v-icon>
          </span>
          <div class="file-text">
            <div class="file-name">
              {{ file.name }}
            </div>
            <div class="file-size">
              {{ formatSize(file.size) }}
            </div>
          </div>
          <v-btn
            icon
            small
            aria-label="Remove file"
            :disabled="loading || confirming"
            class="file-remove"
            @click="removeFile"
          >
            <v-icon size="20">
              mdi-close
            </v-icon>
          </v-btn>
        </div>

        <!-- Drop zone -->
        <div
          v-else
          class="dropzone"
          :class="{ over: dragging, disabled: loading || confirming }"
          role="button"
          tabindex="0"
          @click="openPicker"
          @keyup.enter="openPicker"
          @dragover.prevent="dragging = true"
          @dragleave.prevent="dragging = false"
          @drop.prevent="onDrop"
        >
          <v-icon size="38" color="#22D3EE">
            mdi-cloud-upload-outline
          </v-icon>
          <div class="drop-title">
            Drop your file here, or click to browse
          </div>
          <div class="drop-sub">
            XLSX, XLS or CSV
          </div>
        </div>

        <input
          ref="fileInput"
          type="file"
          accept=".xlsx,.xls,.csv"
          class="d-none"
          @change="onFilePicked"
        >

        <div class="d-flex align-center flex-wrap mt-4">
          <v-btn
            class="primary-btn"
            :disabled="!file || loading || confirming"
            :loading="loading"
            @click="previewImport"
          >
            <v-icon left size="18">
              mdi-clipboard-check-outline
            </v-icon>
            Check rows
          </v-btn>

          <span v-if="loading" class="muted ml-4">
            Checking every row. This can take a moment for large files.
          </span>
        </div>
      </v-card-text>
    </v-card>

    <!-- ============ 2. PREVIEW ============ -->
    <v-card v-if="previewData" class="panel-card mb-5" flat>
      <div class="card-head">
        <span class="card-icon tone-cyan">
          <v-icon size="20">mdi-table-eye</v-icon>
        </span>
        <div>
          <div class="card-title">
            Review before importing
          </div>
          <div class="card-sub">
            Rows marked invalid are skipped. Valid rows are imported.
          </div>
        </div>
      </div>

      <v-card-text class="pt-0">
        <v-row dense>
          <v-col v-for="tile in previewTiles" :key="tile.label" cols="12" sm="4">
            <div class="tile" :class="tile.cls">
              <div class="tile-label">
                {{ tile.label }}
              </div>
              <div class="tile-value">
                {{ tile.value }}
              </div>
            </div>
          </v-col>
        </v-row>

        <v-alert
          v-if="summary.invalid > 0"
          type="warning"
          text
          dense
          class="mt-4 mb-0"
        >
          {{ summary.invalid }} {{ summary.invalid === 1 ? 'row has' : 'rows have' }} problems and will be skipped.
          You can fix {{ summary.invalid === 1 ? 'it' : 'them' }} in your file and upload again, or import the valid rows now.
        </v-alert>

        <v-alert
          v-else
          type="success"
          text
          dense
          class="mt-4 mb-0"
        >
          All rows are valid. You can confirm the import.
        </v-alert>

        <!-- Row filter -->
        <div class="table-bar">
          <v-btn-toggle v-model="rowFilter" mandatory dense class="seg" aria-label="Filter rows">
            <v-btn value="all">
              All ({{ rows.length }})
            </v-btn>
            <v-btn value="valid">
              Valid ({{ summary.valid || 0 }})
            </v-btn>
            <v-btn value="invalid">
              Invalid ({{ summary.invalid || 0 }})
            </v-btn>
          </v-btn-toggle>
        </div>
      </v-card-text>

      <v-data-table
        :headers="headers"
        :items="filteredRows"
        :items-per-page="10"
        :item-class="rowClass"
        :footer-props="{ itemsPerPageText: 'Rows per page' }"
        class="dark-table"
      >
        <template v-slot:item.row="{ item }">
          <span class="row-no">{{ item.row }}</span>
        </template>

        <template v-slot:item.title="{ item }">
          <span class="cell-name">{{ item.title }}</span>
        </template>

        <!-- Grade: actual name + original ID -->
        <template v-slot:item.grade="{ item }">
          <div class="reference-cell">
            <span class="reference-name">
              {{ item.grade }}
            </span>
            <span class="reference-id">
              ID: {{ item.grade_id || '-' }}
            </span>
          </div>
        </template>

        <!-- Subject: actual name + original ID -->
        <template v-slot:item.subject="{ item }">
          <div class="reference-cell">
            <span class="reference-name">
              {{ item.subject }}
            </span>
            <span class="reference-id">
              ID: {{ item.subject_id || '-' }}
            </span>
          </div>
        </template>

        <!-- Term: actual name + original ID -->
        <template v-slot:item.term="{ item }">
          <div class="reference-cell">
            <span class="reference-name">
              {{ item.term }}
            </span>
            <span class="reference-id">
              ID: {{ item.term_id || '-' }}
            </span>
          </div>
        </template>

        <template v-slot:item.status="{ item }">
          <span class="status-pill" :class="item.valid ? 'is-on' : 'is-off'">
            <span class="status-dot" />
            {{ item.valid ? 'Valid' : 'Invalid' }}
          </span>
        </template>

        <template v-slot:item.errors="{ item }">
          <div v-if="item.errors && item.errors.length" class="errors">
            <div v-for="(error, index) in item.errors" :key="index" class="error-line">
              <v-icon size="15">
                mdi-alert-circle-outline
              </v-icon>
              <span>{{ error }}</span>
            </div>
          </div>
          <span v-else class="no-errors">
            <v-icon size="15">mdi-check-circle-outline</v-icon>
            No errors
          </span>
        </template>

        <template v-slot:no-data>
          <div class="empty-state">
            <div class="empty-title">
              No rows to show
            </div>
            <div class="empty-text">
              Try another filter.
            </div>
          </div>
        </template>
      </v-data-table>

      <div class="action-bar">
        <v-btn text class="cancel-btn" :disabled="confirming" @click="resetPreview">
          Start over
        </v-btn>

        <v-spacer />

        <v-btn
          class="success-btn"
          :disabled="summary.valid === 0 || confirming"
          :loading="confirming"
          @click="confirmImport"
        >
          <v-icon left size="18">
            mdi-check-circle-outline
          </v-icon>
          Import {{ summary.valid }} {{ summary.valid === 1 ? 'lesson' : 'lessons' }}
        </v-btn>
      </div>
    </v-card>

    <!-- ============ IMPORT HISTORY ============ -->
    <v-card class="panel-card" flat>
      <div class="card-head">
        <span class="card-icon tone-violet">
          <v-icon size="20">mdi-history</v-icon>
        </span>
        <div>
          <div class="card-title">
            Import history
          </div>
          <div class="card-sub">
            Files you have uploaded before and how each import went.
          </div>
        </div>
        <v-spacer />
        <v-tooltip left>
          <template v-slot:activator="{ on, attrs }">
            <v-btn
              icon
              class="refresh-btn"
              aria-label="Refresh history"
              :loading="historyLoading"
              v-bind="attrs"
              v-on="on"
              @click="loadImportHistory"
            >
              <v-icon>mdi-refresh</v-icon>
            </v-btn>
          </template>
          <span>Refresh</span>
        </v-tooltip>
      </div>

      <v-data-table
        :headers="historyHeaders"
        :items="history"
        :loading="historyLoading"
        :items-per-page="10"
        loading-text="Loading history…"
        :footer-props="{ itemsPerPageText: 'Imports per page' }"
        class="dark-table"
      >
        <template v-slot:item.original_filename="{ item }">
          <div class="history-file">
            <span class="file-icon file-icon--sm">
              <v-icon size="18">mdi-file-excel-outline</v-icon>
            </span>
            <span class="cell-name">{{ item.original_filename || 'Unknown file' }}</span>
          </div>
        </template>

        <template v-slot:item.created_at="{ item }">
          <span class="date-text">{{ formatDate(item.created_at) }}</span>
        </template>

        <template v-slot:item.summary="{ item }">
          <div class="summary-chips">
            <span class="mini mini-blue">{{ summaryOf(item).total }} total</span>
            <span class="mini mini-green">{{ summaryOf(item).valid }} valid</span>
            <span class="mini mini-red">{{ summaryOf(item).invalid }} invalid</span>
          </div>
        </template>

        <template v-slot:item.status="{ item }">
          <span
            class="status-pill"
            :class="item.status === 'confirmed' ? 'is-on' : 'is-wait'"
          >
            <span class="status-dot" />
            {{ statusLabel(item.status) }}
          </span>
        </template>

        <template v-slot:item.actions="{ item }">
          <v-btn
            small
            depressed
            class="details-btn"
            @click="viewHistoryDetails(item)"
          >
            <v-icon left x-small>
              mdi-eye-outline
            </v-icon>
            Details
          </v-btn>
        </template>

        <template v-slot:no-data>
          <div class="empty-state">
            <v-icon size="40" color="#475569">
              mdi-history
            </v-icon>
            <div class="empty-title">
              No imports yet
            </div>
            <div class="empty-text">
              Your uploaded files will be listed here.
            </div>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- ============ CONFIRM DIALOG ============ -->
    <v-dialog v-model="confirmDialog" max-width="460" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title-sm">
          Import these lessons?
        </v-card-title>

        <v-card-text class="dialog-text">
          <strong>{{ summary.valid }}</strong>
          {{ summary.valid === 1 ? 'valid lesson' : 'valid lessons' }}
          will be added.
          <template v-if="summary.invalid > 0">
            <strong>{{ summary.invalid }}</strong>
            invalid {{ summary.invalid === 1 ? 'row' : 'rows' }} will be skipped.
          </template>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" @click="confirmDialog = false">
            Go back
          </v-btn>
          <v-btn class="success-btn" @click="runImport">
            Import now
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ HISTORY DETAILS DIALOG ============ -->
    <v-dialog v-model="historyDialog" max-width="1100" scrollable>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <div>
            Import details
            <div class="dialog-sub">
              {{ selectedHistory ? selectedHistory.original_filename : '' }}
            </div>
          </div>
          <v-spacer />
          <v-btn icon small aria-label="Close" @click="historyDialog = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="dialog-body">
          <v-row dense class="mb-3">
            <v-col v-for="tile in historyTiles" :key="tile.label" cols="4">
              <div class="tile" :class="tile.cls">
                <div class="tile-label">
                  {{ tile.label }}
                </div>
                <div class="tile-value">
                  {{ tile.value }}
                </div>
              </div>
            </v-col>
          </v-row>

          <v-data-table
            :headers="detailHeaders"
            :items="selectedHistoryRows"
            :items-per-page="10"
            :item-class="detailRowClass"
            :footer-props="{ itemsPerPageText: 'Rows per page' }"
            class="dark-table"
          >
            <template v-slot:item.row="{ item }">
              <span class="row-no">{{ item.row }}</span>
            </template>

            <template v-slot:item.status="{ item }">
              <span class="status-pill" :class="item.valid ? 'is-on' : 'is-off'">
                <span class="status-dot" />
                {{ item.valid ? 'Valid' : 'Invalid' }}
              </span>
            </template>

            <template v-slot:item.errors="{ item }">
              <div v-if="item.errors && item.errors.length" class="errors">
                <div v-for="(error, index) in item.errors" :key="index" class="error-line">
                  <v-icon size="15">
                    mdi-alert-circle-outline
                  </v-icon>
                  <span>{{ error }}</span>
                </div>
              </div>
              <span v-else class="no-errors">
                <v-icon size="15">mdi-check-circle-outline</v-icon>
                No errors
              </span>
            </template>

            <template v-slot:no-data>
              <div class="empty-state">
                <div class="empty-title">
                  No row details saved for this import
                </div>
              </div>
            </template>
          </v-data-table>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" @click="historyDialog = false">
            Close
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" timeout="4000" top right>
      {{ snackbar.message }}
      <template v-slot:action="{ attrs }">
        <v-btn text v-bind="attrs" @click="snackbar.show = false">
          Close
        </v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script>
export default {
  middleware: 'auth',

  data () {
    return {
      file: null,
      loading: false,
      confirming: false,
      previewData: null,
      batchId: null,

      dragging: false,
      confirmDialog: false,
      rowFilter: 'all',

      steps: ['Choose file', 'Review rows', 'Import'],

      summary: {
        total: 0,
        valid: 0,
        invalid: 0
      },

      rows: [],

      // ID -> name lookup maps loaded from APIs
      gradeMap: {},
      subjectMap: {},
      termMap: {},

      headers: [
        { text: 'Row', value: 'row', width: '80px' },
        { text: 'Lesson title', value: 'title', minWidth: '180px' },
        { text: 'Grade', value: 'grade', minWidth: '110px' },
        { text: 'Subject', value: 'subject', minWidth: '150px' },
        { text: 'Term', value: 'term', minWidth: '110px' },
        { text: 'Status', value: 'status', width: '120px' },
        { text: 'Problems', value: 'errors', minWidth: '240px', sortable: false }
      ],

      // Import History
      history: [],
      historyLoading: false,

      historyDialog: false,
      selectedHistory: null,
      selectedHistoryRows: [],

      historyHeaders: [
        { text: 'File', value: 'original_filename' },
        { text: 'Uploaded', value: 'created_at' },
        { text: 'Rows', value: 'summary', sortable: false },
        { text: 'Status', value: 'status' },
        { text: '', value: 'actions', sortable: false, align: 'end' }
      ],

      detailHeaders: [
        { text: 'Row', value: 'row', width: '80px' },
        { text: 'Lesson title', value: 'data.title', minWidth: '200px' },
        { text: 'Status', value: 'status', width: '120px' },
        { text: 'Why it is invalid', value: 'errors', minWidth: '250px', sortable: false }
      ],

      snackbar: {
        show: false,
        message: '',
        color: 'success'
      }
    }
  },

  computed: {
    step () {
      if (this.confirming || this.confirmDialog) { return 3 }
      return this.previewData ? 2 : 1
    },

    previewTiles () {
      return [
        { label: 'Total rows', value: this.summary.total || 0, cls: 'tone-blue' },
        { label: 'Valid rows', value: this.summary.valid || 0, cls: 'tone-green' },
        { label: 'Invalid rows', value: this.summary.invalid || 0, cls: 'tone-red' }
      ]
    },

    filteredRows () {
      if (this.rowFilter === 'valid') {
        return this.rows.filter(row => row.valid)
      }

      if (this.rowFilter === 'invalid') {
        return this.rows.filter(row => !row.valid)
      }

      return this.rows
    },

    historySummary () {
      return this.selectedHistory ? this.summaryOf(this.selectedHistory) : { total: 0, valid: 0, invalid: 0 }
    },

    historyTiles () {
      return [
        { label: 'Total rows', value: this.historySummary.total, cls: 'tone-blue' },
        { label: 'Valid rows', value: this.historySummary.valid, cls: 'tone-green' },
        { label: 'Invalid rows', value: this.historySummary.invalid, cls: 'tone-red' }
      ]
    }
  },

  mounted () {
    this.loadImportHistory()
  },

  methods: {
    showMessage (message, color = 'success') {
      this.snackbar.message = message
      this.snackbar.color = color
      this.snackbar.show = true
    },

    /* ----------------------------- File picking ----------------------------- */

    openPicker () {
      if (this.loading || this.confirming) { return }

      if (this.$refs.fileInput) {
        this.$refs.fileInput.click()
      }
    },

    isAllowed (file) {
      return /\.(xlsx|xls|csv)$/i.test((file && file.name) || '')
    },

    setFile (file) {
      if (!file) { return }

      if (!this.isAllowed(file)) {
        this.showMessage('Please choose an XLSX, XLS or CSV file.', 'error')
        return
      }

      this.file = file
    },

    onFilePicked (event) {
      const picked = event.target.files && event.target.files[0]

      this.setFile(picked)

      // Allow choosing the same file again later.
      event.target.value = ''
    },

    onDrop (event) {
      this.dragging = false

      if (this.loading || this.confirming) { return }

      const dropped = event.dataTransfer && event.dataTransfer.files
        ? event.dataTransfer.files[0]
        : null

      this.setFile(dropped)
    },

    removeFile () {
      this.file = null
    },

    formatSize (bytes) {
      if (!bytes && bytes !== 0) { return '' }
      if (bytes < 1024) { return `${bytes} B` }
      if (bytes < 1024 * 1024) { return `${(bytes / 1024).toFixed(1)} KB` }
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    },

    /* ------------------------- Reference data lookup ------------------------- */

    extractList (response) {
      const payload = response.data || response

      const candidates = [
        payload,
        payload.data,
        payload.data?.data,
        payload.grades,
        payload.subjects,
        payload.terms,
        payload.exam_terms,
        payload.data?.grades,
        payload.data?.subjects,
        payload.data?.terms,
        payload.data?.exam_terms
      ]

      const list = candidates.find(item => Array.isArray(item))

      if (!list) {
        throw new Error('Invalid reference data response.')
      }

      return list
    },

    buildNameMap (items) {
      return items.reduce((map, item) => {
        map[String(item.id)] =
          item.name ||
          item.title ||
          `ID: ${item.id}`

        return map
      }, {})
    },

    async loadReferenceData () {
      const [gradesRes, subjectsRes, termsRes] = await Promise.all([
        this.$axios.get('/admin/grades', {
          params: { per_page: 1000 }
        }),

        this.$axios.get('/admin/subjects', {
          params: { per_page: 1000 }
        }),

        this.$axios.get('/admin/exam-terms')
      ])

      this.gradeMap = this.buildNameMap(
        this.extractList(gradesRes)
      )

      this.subjectMap = this.buildNameMap(
        this.extractList(subjectsRes)
      )

      this.termMap = this.buildNameMap(
        this.extractList(termsRes)
      )
    },

    resolveName (map, id) {
      if (id === null || id === undefined || id === '') {
        return '-'
      }

      return map[String(id)] || `Unknown (ID: ${id})`
    },

    /* --------------------------------- Import -------------------------------- */

    async previewImport () {
      if (!this.file || this.loading) { return }

      this.loading = true

      try {
        // Load actual grade, subject and term names.
        await this.loadReferenceData()

        const formData = new FormData()
        formData.append('file', this.file)

        const response = await this.$axios.post(
          '/admin/lessons/import/preview',
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          }
        )

        const result = response.data.data || response.data

        const batchId =
          result.batch_id || result.batch?.batch_id

        if (!batchId) {
          throw new Error(
            'Preview response does not contain a batch ID.'
          )
        }

        this.previewData = result
        this.batchId = batchId

        this.summary = result.summary || {
          total: result.total || 0,
          valid: result.valid || 0,
          invalid: result.invalid || 0
        }

        this.rows = (result.rows || []).map((row) => {
          const data = row.data || {}

          return {
            ...row,

            title: data.title || '-',

            // Preserve original IDs.
            grade_id: data.grade_id,
            subject_id: data.subject_id,
            term_id: data.term_id,

            // Display actual names.
            grade: this.resolveName(
              this.gradeMap,
              data.grade_id
            ),

            subject: this.resolveName(
              this.subjectMap,
              data.subject_id
            ),

            term: this.resolveName(
              this.termMap,
              data.term_id
            )
          }
        })

        // Start on rows that need attention.
        this.rowFilter =
          this.summary.invalid > 0 ? 'invalid' : 'all'

        this.showMessage(
          'Excel file validated successfully.'
        )
      } catch (error) {
        this.showMessage(
          error.response?.data?.message ||
          error.message ||
          'Failed to preview Excel file.',
          'error'
        )
      } finally {
        this.loading = false
      }
    },

    // Opens the confirmation dialog. The import itself runs in runImport().
    confirmImport () {
      if (!this.batchId || this.summary.valid === 0) {
        return
      }

      this.confirmDialog = true
    },

    async runImport () {
      if (!this.batchId || this.summary.valid === 0) {
        return
      }

      this.confirmDialog = false
      this.confirming = true

      try {
        const response = await this.$axios.post(
          '/admin/lessons/import/confirm',
          {
            batch_id: this.batchId
          }
        )

        const result = response.data.data || response.data

        this.showMessage(
          result.message ||
          `${result.created || 0} lessons imported successfully.`
        )

        this.resetPreview()
        this.loadImportHistory()
      } catch (error) {
        this.showMessage(
          error.response?.data?.message ||
          'Failed to confirm import.',
          'error'
        )
      } finally {
        this.confirming = false
      }
    },

    async loadImportHistory () {
      this.historyLoading = true

      try {
        const response = await this.$axios.get(
          '/admin/lessons/import/history'
        )

        this.history = response.data.data || []
      } catch (error) {
        this.showMessage(
          error.response?.data?.message ||
          'Failed to load import history.',
          'error'
        )
      } finally {
        this.historyLoading = false
      }
    },

    viewHistoryDetails (item) {
      this.selectedHistory = item
      this.selectedHistoryRows = item.import_data || []
      this.historyDialog = true
    },

    /* --------------------------------- Helpers -------------------------------- */

    summaryOf (item) {
      const summary = (item && item.summary) || {}

      return {
        total: summary.total || 0,
        valid: summary.valid || 0,
        invalid: summary.invalid || 0
      }
    },

    statusLabel (status) {
      if (!status) { return 'Unknown' }

      return status.charAt(0).toUpperCase() + status.slice(1)
    },

    rowClass (item) {
      return item.valid ? '' : 'row-invalid'
    },

    detailRowClass (item) {
      return item.valid ? '' : 'row-invalid'
    },

    formatDate (date) {
      if (!date) { return '-' }

      return new Date(date).toLocaleString()
    },

    resetPreview () {
      this.file = null
      this.previewData = null
      this.batchId = null
      this.rows = []
      this.rowFilter = 'all'
      this.summary = {
        total: 0,
        valid: 0,
        invalid: 0
      }
    }
  }
}
</script>

<style scoped>
/* ---------- Header ---------- */
.page-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.page-title {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 26px;
  margin: 0;
}
.page-subtitle { color: #94A3B8; font-size: 14px; line-height: 1.5; max-width: 640px; margin: 6px 0 0; }
.muted { color: #94A3B8; font-size: 13px; }

/* ---------- Buttons ---------- */
.ghost-btn {
  color: #CBD5E1 !important;
  border-color: rgba(148, 163, 184, 0.3) !important;
  letter-spacing: 0;
  text-transform: none;
  font-weight: 600;
}
.primary-btn {
  background: linear-gradient(90deg, #22D3EE, #6366F1) !important;
  color: #0B1120 !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  box-shadow: none !important;
}
.success-btn {
  background: #34D399 !important;
  color: #0B1120 !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  box-shadow: none !important;
}
.cancel-btn { color: #94A3B8 !important; text-transform: none; letter-spacing: 0; }
.refresh-btn { color: #22D3EE !important; }
.details-btn {
  background: rgba(34, 211, 238, 0.12) !important;
  color: #22D3EE !important;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}
.v-btn:focus-visible { outline: 2px solid #22D3EE; outline-offset: 2px; }

/* ---------- Steps ---------- */
.steps { display: flex; gap: 8px; flex-wrap: wrap; list-style: none; padding: 0; margin: 0; }
.step { display: inline-flex; align-items: center; gap: 10px; padding: 6px 14px 6px 6px; border-radius: 999px; color: #64748B; }
.step-dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: rgba(148, 163, 184, 0.14);
  color: #94A3B8;
  font-size: 12px;
  font-weight: 700;
}
.step-dot .v-icon { color: inherit !important; }
.step-label { font-size: 13.5px; font-weight: 600; }
.step.active { color: #F1F5F9; background: rgba(34, 211, 238, 0.08); }
.step.active .step-dot { background: #22D3EE; color: #0B1120; }
.step.done { color: #CBD5E1; }
.step.done .step-dot { background: rgba(52, 211, 153, 0.2); color: #34D399; }

/* ---------- Cards ---------- */
.panel-card {
  background: rgba(17, 25, 45, 0.72) !important;
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 14px;
  overflow: hidden;
}
.card-head { display: flex; align-items: center; gap: 12px; padding: 16px 20px; }
.card-icon { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 10px; }
.card-icon .v-icon { color: inherit !important; }
.card-icon.tone-green  { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.card-icon.tone-cyan   { background: rgba(34, 211, 238, 0.12); color: #22D3EE; }
.card-icon.tone-violet { background: rgba(139, 92, 246, 0.14); color: #A78BFA; }
.card-title { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-weight: 600; font-size: 16px; }
.card-sub { color: #94A3B8; font-size: 12.5px; margin-top: 2px; }

/* ---------- Dropzone / file ---------- */
.dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 150px;
  padding: 20px;
  border: 1px dashed rgba(148, 163, 184, 0.35);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.02);
  text-align: center;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.dropzone:hover,
.dropzone:focus-visible,
.dropzone.over { border-color: #22D3EE; background: rgba(34, 211, 238, 0.05); outline: none; }
.dropzone.disabled { opacity: 0.5; pointer-events: none; }
.drop-title { color: #E2E8F0; font-size: 15px; font-weight: 600; margin-top: 8px; }
.drop-sub { color: #64748B; font-size: 12.5px; margin-top: 2px; }

.file-chip {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  border: 1px solid rgba(52, 211, 153, 0.4);
  border-radius: 12px;
  background: rgba(52, 211, 153, 0.06);
}
.file-icon {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: rgba(52, 211, 153, 0.14);
  color: #34D399;
}
.file-icon--sm { width: 34px; height: 34px; border-radius: 8px; }
.file-icon .v-icon { color: inherit !important; }
.file-text { flex: 1; min-width: 0; }
.file-name { color: #F1F5F9; font-weight: 600; font-size: 14.5px; word-break: break-all; }
.file-size { color: #94A3B8; font-size: 12.5px; margin-top: 2px; }
.file-remove { color: #94A3B8 !important; }

/* ---------- Tiles ---------- */
.tile { padding: 14px 16px; border-radius: 12px; border: 1px solid transparent; }
.tile-label { font-size: 12.5px; font-weight: 600; }
.tile-value { font-family: 'Sora', 'Poppins', sans-serif; font-size: 28px; font-weight: 700; margin-top: 4px; line-height: 1.1; }
.tile.tone-blue  { background: rgba(59, 130, 246, 0.1); border-color: rgba(59, 130, 246, 0.25); }
.tile.tone-blue .tile-label, .tile.tone-blue .tile-value { color: #60A5FA; }
.tile.tone-green { background: rgba(52, 211, 153, 0.1); border-color: rgba(52, 211, 153, 0.25); }
.tile.tone-green .tile-label, .tile.tone-green .tile-value { color: #34D399; }
.tile.tone-red   { background: rgba(248, 113, 113, 0.1); border-color: rgba(248, 113, 113, 0.25); }
.tile.tone-red .tile-label, .tile.tone-red .tile-value { color: #F87171; }

.table-bar { margin-top: 18px; }
.seg { background: rgba(255, 255, 255, 0.04) !important; border-radius: 10px; padding: 3px; }
.seg .v-btn {
  height: 34px !important;
  border: 0 !important;
  border-radius: 8px !important;
  background: transparent !important;
  color: #94A3B8 !important;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}
.seg .v-btn--active { background: rgba(34, 211, 238, 0.14) !important; color: #22D3EE !important; }

.action-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 20px;
  border-top: 1px solid rgba(148, 163, 184, 0.12);
  flex-wrap: wrap;
}

/* ---------- Tables ---------- */
.dark-table { background: transparent !important; }
.dark-table ::v-deep table { background: transparent; }
.dark-table ::v-deep th {
  background: rgba(148, 163, 184, 0.05) !important;
  color: #94A3B8 !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  height: 46px !important;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14) !important;
}
.dark-table ::v-deep th .v-icon { color: #94A3B8 !important; }
.dark-table ::v-deep td {
  color: #E2E8F0 !important;
  border-bottom: 1px solid rgba(148, 163, 184, 0.08) !important;
  font-size: 14px;
  padding-top: 10px !important;
  padding-bottom: 10px !important;
  vertical-align: top;
}
.dark-table ::v-deep tbody tr:hover { background: rgba(255, 255, 255, 0.03) !important; }
.dark-table ::v-deep tbody tr.row-invalid { background: rgba(248, 113, 113, 0.05); }
.dark-table ::v-deep tbody tr.row-invalid td:first-child { box-shadow: inset 3px 0 0 #F87171; }
.dark-table ::v-deep .v-data-footer { color: #94A3B8 !important; border-top: 1px solid rgba(148, 163, 184, 0.12) !important; }
.dark-table ::v-deep .v-data-footer .v-icon,
.dark-table ::v-deep .v-select__selection { color: #94A3B8 !important; }

.row-no { color: #64748B; font-weight: 600; }
.cell-name { color: #F1F5F9; font-weight: 600; }
.date-text { color: #CBD5E1; font-size: 13.5px; white-space: nowrap; }
.history-file { display: flex; align-items: center; gap: 12px; min-width: 200px; }

/* Reference cell: actual name + small ID underneath */
.reference-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 0;
}
.reference-name {
  font-size: 13px;
  font-weight: 600;
  color: #e2e8f0;
  line-height: 1.5;
}
.reference-id {
  font-size: 10px;
  font-weight: 500;
  color: #64748b;
  letter-spacing: 0.3px;
}

.summary-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.mini { padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; white-space: nowrap; }
.mini-blue  { background: rgba(59, 130, 246, 0.14); color: #60A5FA; }
.mini-green { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.mini-red   { background: rgba(248, 113, 113, 0.14); color: #F87171; }

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
}
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.status-pill.is-on   { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.status-pill.is-off  { background: rgba(248, 113, 113, 0.14); color: #F87171; }
.status-pill.is-wait { background: rgba(245, 158, 11, 0.16); color: #FBBF24; }

.errors { display: flex; flex-direction: column; gap: 4px; }
.error-line { display: flex; align-items: flex-start; gap: 6px; color: #F87171; font-size: 12.5px; line-height: 1.45; }
.error-line .v-icon { color: inherit !important; margin-top: 1px; }
.no-errors { display: inline-flex; align-items: center; gap: 6px; color: #34D399; font-size: 12.5px; }
.no-errors .v-icon { color: inherit !important; }

.empty-state { display: flex; flex-direction: column; align-items: center; padding: 32px 16px; text-align: center; }
.empty-title { color: #E2E8F0; font-weight: 600; font-size: 15px; margin-top: 8px; }
.empty-text { color: #64748B; font-size: 13px; margin-top: 4px; }

/* ---------- Dialogs ---------- */
.dialog-card { background: #0F1729 !important; border: 1px solid rgba(148, 163, 184, 0.16); border-radius: 14px; }
.dialog-title,
.dialog-title-sm {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  padding: 20px 24px 8px !important;
}
.dialog-sub { color: #94A3B8; font-family: 'Roboto', sans-serif; font-weight: 400; font-size: 13.5px; margin-top: 4px; word-break: break-all; }
.dialog-body { padding: 8px 24px !important; max-height: 70vh; }
.dialog-text { color: #CBD5E1 !important; font-size: 14.5px; line-height: 1.7; }
.dialog-text strong { color: #F1F5F9; }
.dialog-actions { border-top: 1px solid rgba(148, 163, 184, 0.1); padding: 12px 24px !important; }

@media (prefers-reduced-motion: reduce) { .dropzone { transition: none; } }
</style>
