<template>
  <div class="import-history-page">
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <div class="page-eyebrow">
          PAST PAPER MANAGEMENT
        </div>

        <h1 class="page-title">
          Import history
        </h1>

        <p class="page-subtitle">
          Every past paper ZIP you have uploaded. Continue an unfinished import, follow one that is running, or look back at a finished one.
        </p>
      </div>

      <div class="head-actions">
        <v-btn
          outlined
          class="ghost-btn"
          :loading="loading"
          :disabled="cancelling"
          @click="refreshPage"
        >
          <v-icon left size="18">
            mdi-refresh
          </v-icon>
          Refresh
        </v-btn>

        <v-btn
          depressed
          class="primary-btn"
          :disabled="cancelling"
          @click="newImport"
        >
          <v-icon left size="18">
            mdi-plus
          </v-icon>
          New import
        </v-btn>
      </div>
    </div>

    <!-- ============ STATISTICS ============ -->
    <v-row dense class="mb-5">
      <v-col
        v-for="tile in statTiles"
        :key="tile.label"
        cols="6"
        sm="3"
      >
        <div class="stat-tile">
          <div class="stat-icon" :class="tile.cls">
            <v-icon size="21">
              {{ tile.icon }}
            </v-icon>
          </div>

          <div class="stat-value">
            <v-skeleton-loader
              v-if="loadingStats"
              type="text"
              width="55"
            />

            <span v-else>
              {{ tile.value }}
            </span>
          </div>

          <div class="stat-label">
            {{ tile.label }}
          </div>
        </div>
      </v-col>
    </v-row>

    <!-- STATISTICS ERROR -->
    <v-alert
      v-if="statsError"
      type="warning"
      text
      dense
      class="mb-5"
    >
      {{ statsError }}
    </v-alert>

    <!-- LIVE IMPORT TRACKING -->
    <div
      v-if="hasActiveImports || pollError"
      class="live-tracking-panel mb-5"
    >
      <div class="live-tracking-content">
        <div class="live-tracking-icon">
          <v-progress-circular
            v-if="pollRunning"
            indeterminate
            size="23"
            width="2"
            color="cyan"
          />

          <span v-else class="live-indicator" />
        </div>

        <div>
          <div class="live-tracking-title">
            {{ activeImportCount }} background
            {{ activeImportCount === 1 ? 'import' : 'imports' }}
            running
          </div>

          <div class="live-tracking-sub">
            Imports continue on the server, even if you leave this page.
            Progress updates automatically.
          </div>
        </div>
      </div>

      <div class="live-tracking-meta">
        <span class="live-label">
          <v-icon small color="cyan">
            mdi-refresh-auto
          </v-icon>
          Auto-refresh · 5s
        </span>

        <small v-if="lastSyncedAt">
          Updated {{ formatDate(lastSyncedAt) }}
        </small>
      </div>
    </div>

    <v-alert
      v-if="pollError"
      type="warning"
      text
      dense
      class="mb-5"
    >
      <div class="d-flex align-center flex-wrap">
        <span>{{ pollError }}</span>
        <v-spacer />
        <v-btn
          small
          text
          color="warning"
          :disabled="loading || cancelling"
          @click="refreshPage"
        >
          Retry
        </v-btn>
      </div>
    </v-alert>

    <!-- ============ IMPORT BATCHES ============ -->
    <v-card flat class="panel-card">
      <div class="card-head">
        <span class="card-icon">
          <v-icon size="22">
            mdi-history
          </v-icon>
        </span>

        <div>
          <div class="card-title">
            Import batches
          </div>

          <div class="card-sub">
            View previous uploads or continue an unfinished import.
          </div>
        </div>

        <v-spacer />

        <span class="count-label">
          {{ total }} {{ total === 1 ? 'batch' : 'batches' }}
        </span>
      </div>

      <v-card-text class="pt-0">
        <!-- FILTERS -->
        <v-row dense class="mb-3">
          <v-col cols="12" md="7">
            <v-text-field
              v-model="search"
              placeholder="Search filename or batch UUID…"
              prepend-inner-icon="mdi-magnify"
              outlined
              dense
              clearable
              hide-details
              class="dark-field"
              :disabled="cancelling"
              @input="onSearchChange"
            />
          </v-col>

          <v-col cols="8" md="3">
            <v-select
              v-model="status"
              :items="statusOptions"
              label="Import status"
              outlined
              dense
              hide-details
              class="dark-field"
              :disabled="cancelling"
              @change="onStatusChange"
            />
          </v-col>

          <v-col cols="4" md="2">
            <v-btn
              outlined
              block
              height="40"
              class="ghost-btn"
              :disabled="cancelling"
              @click="resetFilters"
            >
              <v-icon left small>
                mdi-filter-remove-outline
              </v-icon>
              Reset
            </v-btn>
          </v-col>
        </v-row>

        <!-- QUICK FILTERS -->
        <div class="filter-tabs mb-5" role="group" aria-label="Quick status filters">
          <button
            v-for="filter in quickFilters"
            :key="filter.value"
            type="button"
            class="filter-tab"
            :class="{ 'filter-active': status === filter.value }"
            :aria-pressed="status === filter.value"
            :disabled="cancelling"
            @click="selectFilter(filter.value)"
          >
            {{ filter.label }}
          </button>
        </div>

        <!-- LOADING -->
        <div v-if="loading" class="loading-state">
          <v-skeleton-loader
            v-for="index in 3"
            :key="index"
            type="list-item-three-line, actions"
            class="skeleton-card mb-3"
          />
        </div>

        <!-- ERROR -->
        <v-alert
          v-else-if="pageError"
          type="error"
          text
        >
          <div class="d-flex align-center flex-wrap">
            <span>{{ pageError }}</span>
            <v-spacer />
            <v-btn
              small
              text
              color="error"
              @click="loadHistory"
            >
              Retry
            </v-btn>
          </div>
        </v-alert>

        <!-- EMPTY STATE -->
        <div
          v-else-if="!batches.length"
          class="empty-state"
        >
          <div class="empty-icon">
            <v-icon size="46">
              mdi-folder-zip-outline
            </v-icon>
          </div>

          <h3>No import batches found</h3>

          <p v-if="search || status !== 'all'">
            Try changing your search or status filter.
          </p>

          <p v-else>
            Upload your first past paper ZIP package to get started.
          </p>

          <v-btn
            v-if="search || status !== 'all'"
            outlined
            class="ghost-btn"
            @click="resetFilters"
          >
            Clear filters
          </v-btn>

          <v-btn
            v-else
            depressed
            class="primary-btn"
            @click="newImport"
          >
            <v-icon left small>
              mdi-upload
            </v-icon>
            Upload ZIP
          </v-btn>
        </div>

        <!-- ============ IMPORT BATCH CARDS ============ -->
        <div v-else class="batch-list">
          <div
            v-for="batch in batches"
            :key="batch.id"
            class="batch-card"
            :class="'batch-' + batch.status"
          >
            <!-- BATCH HEADER -->
            <div class="batch-header">
              <div class="file-icon">
                <v-icon size="27">
                  mdi-folder-zip-outline
                </v-icon>
              </div>

              <div class="batch-heading">
                <div class="batch-number">
                  IMPORT BATCH #{{ batch.id }}
                </div>

                <div class="batch-filename">
                  {{ batch.original_filename }}
                </div>

                <div class="batch-meta">
                  <span>
                    <v-icon size="14">
                      mdi-calendar-outline
                    </v-icon>

                    {{ formatDate(batch.created_at) }}
                  </span>

                  <span>
                    <v-icon size="14">
                      mdi-file-outline
                    </v-icon>

                    {{ formatFileSize(batch.file_size) }}
                  </span>

                  <span v-if="batch.creator">
                    <v-icon size="14">
                      mdi-account-outline
                    </v-icon>

                    {{ batch.creator.name }}
                  </span>
                </div>
              </div>

              <span
                class="status-tag"
                :class="'status-' + batch.status"
              >
                <v-icon size="14">
                  {{ statusIcon(batch.status) }}
                </v-icon>

                {{ statusLabel(batch.status) }}
              </span>
            </div>

            <!-- PAPER DETAILS -->
            <div
              v-if="paperTitle(batch)"
              class="paper-info"
            >
              <v-icon size="19" color="cyan">
                mdi-file-document-outline
              </v-icon>

              <div>
                <div class="paper-title">
                  {{ paperTitle(batch) }}
                </div>

                <div class="paper-tags">
                  <span v-if="paperInfo(batch).grade_name">
                    {{ paperInfo(batch).grade_name }}
                  </span>

                  <span v-if="paperInfo(batch).subject_name">
                    {{ paperInfo(batch).subject_name }}
                  </span>

                  <span
                    v-if="paperInfo(batch).government_exam_subject_name"
                  >
                    {{ paperInfo(batch).government_exam_subject_name }}
                  </span>

                  <span v-if="paperInfo(batch).al_stream">
                    {{ streamLabel(paperInfo(batch).al_stream) }}
                  </span>

                  <span v-if="paperInfo(batch).year">
                    {{ paperInfo(batch).year }}
                  </span>

                  <span v-if="paperInfo(batch).medium">
                    {{ mediumLabel(paperInfo(batch).medium) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- BATCH STATISTICS -->
            <div class="batch-stats">
              <div class="batch-stat">
                <span>Total questions</span>

                <strong>
                  {{ count(batch.total_questions) }}
                </strong>
              </div>

              <div class="batch-stat">
                <span>Valid questions</span>

                <strong class="text-green">
                  {{ count(batch.valid_questions) }}
                </strong>
              </div>

              <div class="batch-stat">
                <span>Invalid questions</span>

                <strong
                  :class="count(batch.invalid_questions)
                    ? 'text-red'
                    : ''"
                >
                  {{ count(batch.invalid_questions) }}
                </strong>
              </div>

              <div class="batch-stat">
                <span>Images</span>

                <strong class="text-violet">
                  {{ count(batch.total_images) }}
                </strong>
              </div>

              <div class="batch-stat">
                <span>Imported</span>

                <strong class="text-cyan">
                  {{ count(batch.imported_questions) }}
                </strong>
              </div>
            </div>

            <!-- REVIEW PROGRESS (hidden while import is running) -->
            <div
              v-if="!showImportProgress(batch)"
              class="review-progress"
            >
              <div class="progress-header">
                <span>Review progress</span>

                <strong
                  :class="reviewProgress(batch) === 100
                    ? 'text-green'
                    : 'text-cyan'"
                >
                  {{ reviewProgress(batch) }}%
                </strong>
              </div>

              <v-progress-linear
                :value="reviewProgress(batch)"
                :color="reviewProgress(batch) === 100
                  ? 'success'
                  : 'cyan'"
                background-color="#303a4d"
                height="7"
                rounded
              />

              <div class="progress-caption">
                {{ count(batch.reviewed_questions) }} of
                {{ count(batch.total_questions) }}
                questions reviewed
              </div>
            </div>

            <!-- DATABASE IMPORT PROGRESS -->
            <div
              v-if="showImportProgress(batch)"
              class="database-progress"
              :class="{
                'database-progress-completed':
                  batch.status === 'completed',

                'database-progress-failed':
                  batch.status === 'failed'
              }"
            >
              <div class="database-progress-header">
                <div class="database-progress-heading">
                  <v-icon
                    size="23"
                    :color="importProgressColor(batch)"
                  >
                    {{ statusIcon(batch.status) }}
                  </v-icon>

                  <div>
                    <div class="database-progress-title">
                      Database import
                    </div>

                    <div class="database-progress-message">
                      {{ importStageLabel(batch) }}
                    </div>
                  </div>
                </div>

                <strong
                  class="database-progress-value"
                  :class="{
                    'text-green': batch.status === 'completed',
                    'text-red': batch.status === 'failed',
                    'text-cyan': isProcessing(batch)
                  }"
                >
                  {{ importPercentage(batch) }}%
                </strong>
              </div>

              <v-progress-linear
                :value="importPercentage(batch)"
                :indeterminate="batch.status === 'queued'"
                :color="importProgressColor(batch)"
                background-color="#303a4d"
                height="9"
                rounded
                class="mt-3"
              />

              <!-- IMPORT COUNTERS -->
              <v-row dense class="mt-3">
                <v-col
                  v-for="item in importCounters(batch)"
                  :key="item.label"
                  cols="12"
                  sm="4"
                >
                  <div class="import-counter">
                    <div class="import-counter-heading">
                      <v-icon
                        size="17"
                        :color="importProgressColor(batch)"
                      >
                        {{ item.icon }}
                      </v-icon>

                      <span>{{ item.label }}</span>
                    </div>

                    <div class="import-counter-value">
                      {{ item.current }}

                      <span>/ {{ item.total }}</span>
                    </div>

                    <v-progress-linear
                      :value="item.percentage"
                      :color="importProgressColor(batch)"
                      background-color="#303a4d"
                      height="4"
                      rounded
                      class="mt-2"
                    />
                  </div>
                </v-col>
              </v-row>

              <!-- PROGRESS FOOTER -->
              <div class="database-progress-footer">
                <span v-if="batch.status === 'queued'">
                  Waiting for background worker
                </span>

                <span v-else-if="batch.status === 'importing'">
                  <v-icon small color="cyan">
                    mdi-cloud-sync-outline
                  </v-icon>

                  Background import running
                </span>

                <span
                  v-else-if="batch.status === 'completed'"
                  class="text-green"
                >
                  <v-icon small color="success">
                    mdi-check-circle-outline
                  </v-icon>

                  Import completed successfully
                </span>

                <span
                  v-else-if="batch.status === 'failed'"
                  class="text-red"
                >
                  Import did not complete
                </span>

                <span v-if="importLastUpdated(batch)">
                  Updated {{ formatDate(importLastUpdated(batch)) }}
                </span>
              </div>
            </div>

            <!-- ERROR MESSAGE -->
            <v-alert
              v-if="batch.error_message"
              type="error"
              text
              dense
              class="mt-4 mb-0"
            >
              {{ batch.error_message }}
            </v-alert>

            <!-- IMPORTED PAPER -->
            <div
              v-if="batch.past_paper_id"
              class="imported-info mt-4"
            >
              <v-icon size="18" color="success">
                mdi-check-circle-outline
              </v-icon>

              <span>
                Imported past paper #{{ batch.past_paper_id }}
              </span>
            </div>

            <!-- BATCH FOOTER -->
            <div class="batch-footer">
              <div class="batch-uuid">
                <v-icon size="14">
                  mdi-identifier
                </v-icon>

                <span>{{ batch.uuid }}</span>
              </div>

              <div class="batch-actions">
                <v-btn
                  v-if="batch.can_cancel && !isProcessing(batch)"
                  outlined
                  small
                  class="cancel-outline-btn"
                  :disabled="cancelling"
                  @click="openCancelDialog(batch)"
                >
                  <v-icon left small>
                    mdi-close-circle-outline
                  </v-icon>
                  Cancel
                </v-btn>

                <v-btn
                  depressed
                  small
                  class="primary-btn"
                  :disabled="cancelling"
                  @click="openBatch(batch)"
                >
                  {{ batchActionLabel(batch) }}

                  <v-icon right small>
                    mdi-arrow-right
                  </v-icon>
                </v-btn>
              </div>
            </div>
          </div>
        </div>

        <!-- ============ PAGINATION ============ -->
        <div
          v-if="total > 0 && !pageError"
          class="pagination-footer"
        >
          <div class="pagination-info">
            Showing {{ firstItem }}–{{ lastItem }}
            of {{ total }} batches
          </div>

          <div class="pagination-controls">
            <v-select
              v-model="perPage"
              :items="[10, 20, 50, 100]"
              outlined
              dense
              hide-details
              class="dark-field per-page-select"
              aria-label="Batches per page"
              :disabled="loading || cancelling"
              @change="onPerPageChange"
            />

            <v-pagination
              v-model="page"
              :length="lastPage"
              :total-visible="5"
              :disabled="loading || cancelling"
              color="#22D3EE"
              class="page-nav"
              @input="onPageChange"
            />
          </div>
        </div>
      </v-card-text>
    </v-card>

    <!-- ============ CANCEL CONFIRMATION ============ -->
    <v-dialog
      v-model="cancelDialog"
      max-width="480"
      :persistent="cancelling"
    >
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <v-icon left color="error">
            mdi-alert-circle-outline
          </v-icon>

          Cancel import batch?
        </v-card-title>

        <v-card-text class="dialog-text">
          <template v-if="selectedBatch">
            <p>
              You are about to cancel import batch
              #{{ selectedBatch.id }}.
            </p>

            <div class="cancel-filename mb-4">
              {{ selectedBatch.original_filename }}
            </div>

            <v-alert type="warning" text dense class="mb-0">
              The temporary ZIP file and extracted images will
              be removed. To restart this import, you will
              need to upload the ZIP package again.
            </v-alert>
          </template>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />

          <v-btn
            text
            class="cancel-btn"
            :disabled="cancelling"
            @click="closeCancelDialog"
          >
            Keep batch
          </v-btn>

          <v-btn
            depressed
            class="danger-btn"
            :loading="cancelling"
            :disabled="!selectedBatch"
            @click="cancelBatch"
          >
            Cancel import
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- NOTIFICATIONS -->
    <v-snackbar
      v-model="snack.show"
      :color="snack.color"
      :timeout="5000"
      bottom
    >
      {{ snack.text }}
    </v-snackbar>
  </div>
</template>

<script>
const API = '/admin/past-paper-imports'

export default {
  middleware: 'auth',

  data () {
    return {
      loading: true,
      loadingStats: true,
      cancelling: false,
      destroyed: false,

      batches: [],
      statistics: {},

      pageError: '',
      statsError: '',

      search: '',
      status: 'all',

      page: 1,
      perPage: 20,
      total: 0,
      lastPage: 1,

      searchTimer: null,
      requestId: 0,
      statsRequestId: 0,

      // Background import tracking
      pollTimer: null,
      pollRunning: false,
      pollGeneration: 0,
      pollFailures: 0,
      pollError: '',
      lastSyncedAt: null,

      cancelDialog: false,
      selectedBatch: null,

      statusOptions: [
        { text: 'All statuses', value: 'all' },
        { text: 'Pending', value: 'pending' },
        { text: 'Validating', value: 'validating' },
        { text: 'Awaiting review', value: 'review_required' },
        { text: 'Ready to import', value: 'ready' },
        { text: 'Queued', value: 'queued' },
        { text: 'Importing', value: 'importing' },
        { text: 'Completed', value: 'completed' },
        { text: 'Failed', value: 'failed' },
        { text: 'Cancelled', value: 'cancelled' }
      ],

      snack: {
        show: false,
        text: '',
        color: 'success'
      }
    }
  },

  computed: {
    statTiles () {
      const stats = this.statistics

      return [
        {
          label: 'Total imports',
          value: this.statValue(stats.total_batches),
          icon: 'mdi-folder-zip-outline',
          cls: 'tone-blue'
        },
        {
          label: 'Awaiting review',
          value: this.statValue(stats.review_required),
          icon: 'mdi-clipboard-text-clock-outline',
          cls: 'tone-amber'
        },
        {
          label: 'Ready to import',
          value: this.statValue(stats.ready),
          icon: 'mdi-shield-check-outline',
          cls: 'tone-cyan'
        },
        {
          label: 'Processing',
          value: this.statValue(stats.processing),
          icon: 'mdi-progress-clock',
          cls: 'tone-cyan'
        },
        {
          label: 'Completed',
          value: this.statValue(stats.completed),
          icon: 'mdi-check-circle-outline',
          cls: 'tone-green'
        },
        {
          label: 'Failed',
          value: this.statValue(stats.failed),
          icon: 'mdi-alert-circle-outline',
          cls: 'tone-red'
        },
        {
          label: 'Cancelled',
          value: this.statValue(stats.cancelled),
          icon: 'mdi-cancel',
          cls: 'tone-grey'
        },
        {
          label: 'Imported questions',
          value: this.statValue(stats.imported_questions),
          icon: 'mdi-file-document-check-outline',
          cls: 'tone-green'
        }
      ]
    },

    quickFilters () {
      return [
        { label: 'All imports', value: 'all' },
        { label: 'Awaiting review', value: 'review_required' },
        { label: 'Ready', value: 'ready' },
        { label: 'Queued', value: 'queued' },
        { label: 'Importing', value: 'importing' },
        { label: 'Completed', value: 'completed' },
        { label: 'Failed', value: 'failed' },
        { label: 'Cancelled', value: 'cancelled' }
      ]
    },

    activeImportCount () {
      return Math.max(
        this.count(this.statistics.processing),
        this.batches.filter(batch =>
          this.isProcessing(batch)
        ).length
      )
    },

    hasActiveImports () {
      return this.activeImportCount > 0
    },

    firstItem () {
      return this.total
        ? ((this.page - 1) * this.perPage) + 1
        : 0
    },

    lastItem () {
      return Math.min(
        this.page * this.perPage,
        this.total
      )
    }
  },

  async mounted () {
    await this.refreshPage()
  },

  beforeDestroy () {
    this.destroyed = true

    this.requestId++
    this.statsRequestId++

    clearTimeout(this.searchTimer)
    this.searchTimer = null

    this.stopHistoryPolling()
  },

  beforeRouteLeave (to, from, next) {
    if (this.cancelling) {
      this.notify(
        'Please wait until cancellation is completed.',
        'warning'
      )

      next(false)
      return
    }

    next()
  },

  methods: {
    /* =========================
       LIVE HISTORY POLLING
    ========================== */

    startHistoryPolling () {
      if (this.destroyed) {
        return
      }

      this.stopHistoryPolling()

      this.pollFailures = 0

      const generation = this.pollGeneration

      this.scheduleHistoryPoll(
        generation,
        this.hasActiveImports ? 5000 : 30000
      )
    },

    stopHistoryPolling () {
      this.pollGeneration++

      if (this.pollTimer !== null) {
        clearTimeout(this.pollTimer)
        this.pollTimer = null
      }

      this.pollRunning = false
    },

    scheduleHistoryPoll (generation, delay = 5000) {
      if (
        this.destroyed ||
        generation !== this.pollGeneration
      ) {
        return
      }

      if (this.pollTimer !== null) {
        clearTimeout(this.pollTimer)
      }

      this.pollTimer = setTimeout(() => {
        this.pollTimer = null

        this.pollHistory(generation)
      }, delay)
    },

    async pollHistory (generation) {
      if (
        this.destroyed ||
        generation !== this.pollGeneration
      ) {
        return
      }

      if (
        this.loading ||
        this.loadingStats ||
        this.cancelling ||
        this.cancelDialog ||
        this.pollRunning ||
        this.searchTimer !== null ||
        document.hidden
      ) {
        this.scheduleHistoryPoll(
          generation,
          document.hidden ? 30000 : 5000
        )

        return
      }

      this.pollRunning = true

      const historyRequestId = this.requestId + 1
      const statsRequestId = this.statsRequestId + 1

      let nextDelay = 5000

      try {
        const results = await Promise.all([
          this.loadHistory(true),
          this.loadStatistics(true)
        ])

        if (
          this.destroyed ||
          generation !== this.pollGeneration
        ) {
          return
        }

        // A manual search or refresh superseded this poll.
        if (
          historyRequestId !== this.requestId ||
          statsRequestId !== this.statsRequestId
        ) {
          return
        }

        if (results.every(Boolean)) {
          this.pollFailures = 0
          this.pollError = ''
          this.lastSyncedAt = new Date().toISOString()

          nextDelay = this.hasActiveImports
            ? 5000
            : 30000
        } else {
          this.pollFailures++

          this.pollError =
            'Unable to refresh live import progress. ' +
            'The server may still be processing your imports.'

          nextDelay = Math.min(
            60000,
            5000 * 2 ** Math.min(this.pollFailures, 4)
          )
        }
      } finally {
        if (
          !this.destroyed &&
          generation === this.pollGeneration
        ) {
          this.pollRunning = false

          this.scheduleHistoryPoll(
            generation,
            nextDelay
          )
        }
      }
    },

    /* =========================
       LOAD IMPORT HISTORY
    ========================== */

    async loadHistory (silent = false) {
      if (this.destroyed) {
        return false
      }

      // Only explicit true enables silent mode.
      silent = silent === true

      const requestId = ++this.requestId

      if (!silent) {
        this.loading = true
        this.pageError = ''
      }

      try {
        const params = {
          page: this.page,
          per_page: this.perPage
        }

        const search = String(this.search || '').trim()

        if (search) {
          params.search = search
        }

        if (this.status !== 'all') {
          params.status = this.status
        }

        const response = await this.$axios.$get(
          API,
          {
            params,
            timeout: 15000
          }
        )

        if (
          this.destroyed ||
          requestId !== this.requestId
        ) {
          return false
        }

        const paginator = Array.isArray(response.data)
          ? response
          : response.data

        if (
          !paginator ||
          !Array.isArray(paginator.data)
        ) {
          throw new Error(
            'Invalid import history response.'
          )
        }

        const lastPage = Math.max(
          1,
          Number(paginator.last_page) || 1
        )

        if (this.page > lastPage) {
          this.page = lastPage

          return await this.loadHistory(silent)
        }

        this.batches = paginator.data
        this.total = Number(paginator.total) || 0
        this.lastPage = lastPage

        this.page = Number(
          paginator.current_page
        ) || this.page

        this.perPage = Number(
          paginator.per_page
        ) || this.perPage

        this.pageError = ''

        return true
      } catch (error) {
        if (
          this.destroyed ||
          requestId !== this.requestId
        ) {
          return false
        }

        const message = this.errorMessage(
          error,
          'Unable to load import history.'
        )

        if (silent) {
          // Keep the previous cards visible.
          this.pollError = message

          const status = error.response &&
            error.response.status

          if ([401, 403].includes(status)) {
            this.stopHistoryPolling()
          }
        } else {
          this.batches = []
          this.pageError = message
        }

        return false
      } finally {
        if (
          !this.destroyed &&
          requestId === this.requestId &&
          !silent
        ) {
          this.loading = false
        }
      }
    },

    /* =========================
       LOAD STATISTICS
    ========================== */

    async loadStatistics (silent = false) {
      if (this.destroyed) {
        return false
      }

      silent = silent === true

      const requestId = ++this.statsRequestId

      if (!silent) {
        this.loadingStats = true
        this.statsError = ''
      }

      try {
        const response = await this.$axios.$get(
          `${API}/statistics`,
          {
            timeout: 15000
          }
        )

        if (
          this.destroyed ||
          requestId !== this.statsRequestId
        ) {
          return false
        }

        const stats = response.data || response

        if (
          !stats ||
          typeof stats !== 'object' ||
          stats.total_batches === undefined
        ) {
          throw new Error(
            'Invalid statistics response.'
          )
        }

        this.statistics = stats
        this.statsError = ''

        return true
      } catch (error) {
        if (
          this.destroyed ||
          requestId !== this.statsRequestId
        ) {
          return false
        }

        const message = this.errorMessage(
          error,
          'Unable to load import statistics.'
        )

        if (silent) {
          this.pollError = message

          const status = error.response &&
            error.response.status

          if ([401, 403].includes(status)) {
            this.stopHistoryPolling()
          }
        } else {
          this.statsError = message
        }

        return false
      } finally {
        if (
          !this.destroyed &&
          requestId === this.statsRequestId &&
          !silent
        ) {
          this.loadingStats = false
        }
      }
    },

    async refreshPage () {
      clearTimeout(this.searchTimer)
      this.searchTimer = null

      this.stopHistoryPolling()
      this.pollError = ''

      const results = await Promise.all([
        this.loadHistory(),
        this.loadStatistics()
      ])

      if (this.destroyed) {
        return
      }

      if (results.every(Boolean)) {
        this.lastSyncedAt = new Date().toISOString()
        this.startHistoryPolling()
      }
    },

    /* =========================
       SEARCH & FILTERS
    ========================== */

    onSearchChange () {
      clearTimeout(this.searchTimer)

      // Invalidate the previous history request.
      this.requestId++

      this.page = 1
      this.loading = true

      this.searchTimer = setTimeout(() => {
        this.searchTimer = null

        if (!this.destroyed) {
          this.loadHistory()
        }
      }, 400)
    },

    onStatusChange () {
      clearTimeout(this.searchTimer)
      this.searchTimer = null

      this.page = 1

      this.loadHistory()
    },

    selectFilter (status) {
      if (this.status === status) {
        return
      }

      this.status = status
      this.onStatusChange()
    },

    resetFilters () {
      clearTimeout(this.searchTimer)
      this.searchTimer = null

      this.search = ''
      this.status = 'all'
      this.page = 1

      this.loadHistory()
    },

    onPageChange () {
      clearTimeout(this.searchTimer)
      this.searchTimer = null

      this.loadHistory()
    },

    onPerPageChange () {
      clearTimeout(this.searchTimer)
      this.searchTimer = null

      this.page = 1

      this.loadHistory()
    },

    /* =========================
       NAVIGATION
    ========================== */

    newImport () {
      this.$router.push(
        '/past-papers/past-paper-import'
      )
    },

    openBatch (batch) {
      if (!batch || !batch.id) {
        return
      }

      this.$router.push({
        path: '/past-papers/past-paper-import-review',
        query: {
          id: batch.id
        }
      })
    },

    batchActionLabel (batch) {
      if (this.isProcessing(batch)) {
        return 'View progress'
      }

      if (batch.status === 'completed') {
        return 'View result'
      }

      if (batch.status === 'failed') {
        return 'View error'
      }

      if (batch.status === 'ready') {
        return 'Open batch'
      }

      if (batch.can_edit) {
        return 'Continue review'
      }

      return 'View details'
    },

    /* =========================
       CANCEL BATCH
    ========================== */

    openCancelDialog (batch) {
      if (
        this.cancelling ||
        !batch ||
        !batch.can_cancel ||
        this.isProcessing(batch)
      ) {
        return
      }

      this.selectedBatch = batch
      this.cancelDialog = true
    },

    closeCancelDialog () {
      if (this.cancelling) {
        return
      }

      this.cancelDialog = false
      this.selectedBatch = null
    },

    async cancelBatch () {
      if (
        this.cancelling ||
        !this.selectedBatch ||
        !this.selectedBatch.can_cancel ||
        this.isProcessing(this.selectedBatch)
      ) {
        return
      }

      const batchId = this.selectedBatch.id

      clearTimeout(this.searchTimer)

      this.cancelling = true

      try {
        const response = await this.$axios.$post(
          `${API}/${batchId}/cancel`
        )

        if (
          !response.data ||
          response.data.status !== 'cancelled'
        ) {
          throw new Error(
            'Unable to verify batch cancellation.'
          )
        }

        this.cancelDialog = false
        this.selectedBatch = null

        this.notify(
          response.cleanup_pending
            ? 'Batch cancelled. File cleanup is pending.'
            : 'Import batch cancelled successfully.',
          response.cleanup_pending
            ? 'warning'
            : 'success'
        )

        await this.refreshPage()
      } catch (error) {
        this.cancelDialog = false
        this.selectedBatch = null

        this.notify(
          this.errorMessage(
            error,
            'Unable to cancel the import batch.'
          ),
          'error'
        )

        // Recheck the server state before another attempt.
        await this.refreshPage()
      } finally {
        this.cancelling = false
      }
    },

    /* =========================
       DISPLAY HELPERS
    ========================== */

    isProcessing (batch) {
      return Boolean(
        batch &&
        ['queued', 'importing'].includes(batch.status)
      )
    },

    showImportProgress (batch) {
      return Boolean(
        batch &&
        (
          this.isProcessing(batch) ||
          batch.status === 'completed' ||
          (
            batch.status === 'failed' &&
            (
              batch.queued_at ||
              batch.import_started_at ||
              (batch.progress && batch.progress.started_at)
            )
          )
        )
      )
    },

    importPercentage (batch) {
      const progress = batch.progress || {}

      const value = progress.percentage != null
        ? progress.percentage
        : batch.import_progress

      return Math.max(
        0,
        Math.min(100, Number(value) || 0)
      )
    },

    importProgressColor (batch) {
      if (batch.status === 'completed') {
        return 'success'
      }

      if (batch.status === 'failed') {
        return 'error'
      }

      if (batch.status === 'queued') {
        return 'warning'
      }

      return 'cyan'
    },

    importStageLabel (batch) {
      const progress = batch.progress || {}

      const stage = progress.stage ||
        batch.import_stage ||
        batch.status

      const labels = {
        queued: 'Waiting for background worker',
        validating: 'Validating import package',
        uploading_images: 'Uploading optimized images',
        saving_paper: 'Saving past paper',
        saving_questions: 'Saving questions and answers',
        finalizing: 'Finalizing import',
        completed: 'All data imported successfully',
        failed: 'Import failed'
      }

      return progress.message ||
        batch.import_message ||
        labels[stage] ||
        'Preparing import'
    },

    importLastUpdated (batch) {
      const progress = batch.progress || {}

      return progress.last_progress_at ||
        batch.last_progress_at ||
        null
    },

    importCounters (batch) {
      const progress = batch.progress || {}
      const images = progress.images || {}
      const questions = progress.questions || {}
      const options = progress.options || {}
      const config = batch.paper_configuration || {}

      const questionTotal = this.count(
        questions.total != null
          ? questions.total
          : batch.total_questions
      )

      const rows = [
        {
          label: 'Images uploaded',
          icon: 'mdi-cloud-upload-outline',

          current: this.count(
            images.uploaded != null
              ? images.uploaded
              : batch.uploaded_images
          ),

          total: this.count(
            images.total != null
              ? images.total
              : batch.total_images
          )
        },
        {
          label: 'Questions imported',
          icon: 'mdi-file-document-outline',

          current: this.count(
            questions.imported != null
              ? questions.imported
              : batch.imported_questions
          ),

          total: questionTotal
        },
        {
          label: 'Answer options',
          icon: 'mdi-format-list-checks',

          current: this.count(
            options.imported != null
              ? options.imported
              : batch.imported_options
          ),

          total: this.count(
            options.expected != null
              ? options.expected
              : questionTotal *
                this.count(config.options_per_question)
          )
        }
      ]

      return rows.map(row => ({
        ...row,

        percentage: row.total > 0
          ? Math.max(
            0,
            Math.min(
              100,
              Math.round(row.current / row.total * 100)
            )
          )
          : batch.status === 'completed' ? 100 : 0
      }))
    },

    count (value) {
      return Math.max(0, Number(value) || 0)
    },

    statValue (value) {
      return value === undefined || value === null
        ? '—'
        : this.count(value)
    },

    reviewProgress (batch) {
      const total = this.count(batch.total_questions)
      const reviewed = this.count(batch.reviewed_questions)

      if (!total) {
        return 0
      }

      return Math.min(
        100,
        Math.round((reviewed / total) * 100)
      )
    },

    paperInfo (batch) {
      return {
        ...(batch.metadata || {}),
        ...(batch.paper_configuration || {})
      }
    },

    paperTitle (batch) {
      return (
        this.paperInfo(batch).title ||
        (batch.past_paper && batch.past_paper.title) ||
        (batch.pastPaper && batch.pastPaper.title) ||
        null
      )
    },

    statusLabel (status) {
      const labels = {
        pending: 'Pending',
        validating: 'Validating',
        review_required: 'Awaiting review',
        ready: 'Ready',
        queued: 'Queued',
        importing: 'Importing',
        completed: 'Completed',
        failed: 'Failed',
        cancelled: 'Cancelled'
      }

      return labels[status] || status || 'Unknown'
    },

    statusIcon (status) {
      const icons = {
        pending: 'mdi-clock-outline',
        validating: 'mdi-file-search-outline',
        review_required: 'mdi-clipboard-text-clock-outline',
        ready: 'mdi-shield-check-outline',
        queued: 'mdi-clock-fast',
        importing: 'mdi-database-import-outline',
        completed: 'mdi-check-circle-outline',
        failed: 'mdi-alert-circle-outline',
        cancelled: 'mdi-cancel'
      }

      return icons[status] || 'mdi-help-circle-outline'
    },

    mediumLabel (medium) {
      const labels = {
        si: 'Sinhala Medium',
        en: 'English Medium',
        ta: 'Tamil Medium'
      }

      return labels[medium] || medium
    },

    streamLabel (stream) {
      const labels = {
        bio: 'Biological Science',
        maths: 'Physical Science',
        technology: 'Technology',
        arts: 'Arts',
        commerce: 'Commerce'
      }

      return labels[stream] || stream
    },

    formatFileSize (bytes) {
      const size = Number(bytes) || 0

      if (size <= 0) {
        return '—'
      }

      if (size < 1024) {
        return `${size} B`
      }

      if (size < 1024 * 1024) {
        return `${(size / 1024).toFixed(1)} KB`
      }

      return `${(size / (1024 * 1024)).toFixed(2)} MB`
    },

    formatDate (value) {
      if (!value) {
        return '—'
      }

      const date = new Date(value)

      if (Number.isNaN(date.getTime())) {
        return '—'
      }

      return date.toLocaleString('en-GB', {
        timeZone: 'Asia/Colombo',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
    },

    /* =========================
       ERROR HANDLING
    ========================== */

    errorMessage (error, fallback) {
      const response = error && error.response
      const data = response && response.data

      if (response && response.status === 401) {
        return 'Your session has expired. Please sign in again.'
      }

      if (response && response.status === 403) {
        return 'You do not have permission to manage imports.'
      }

      if (data && data.errors) {
        const messages = Object.values(data.errors)
          .reduce((all, item) => all.concat(item), [])

        if (messages.length) {
          return messages.join(' ')
        }
      }

      return (
        (data && data.message) ||
        (!response && error && error.message) ||
        fallback
      )
    },

    notify (text, color = 'success') {
      this.snack = {
        show: true,
        text,
        color
      }
    }
  }
}
</script>

<style scoped>
/* ========================================
   HEADER
======================================== */

.page-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.page-eyebrow { color: #22D3EE; font-size: 11px; font-weight: 700; letter-spacing: 1.4px; margin-bottom: 6px; }
.page-title {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 26px;
  margin: 0;
}
.page-subtitle { color: #94A3B8; font-size: 14px; line-height: 1.5; max-width: 660px; margin: 6px 0 0; }
.head-actions { display: flex; gap: 10px; flex-wrap: wrap; }

/* ========================================
   BUTTONS
======================================== */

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
.cancel-btn { color: #94A3B8 !important; text-transform: none; letter-spacing: 0; }
.cancel-outline-btn {
  color: #F87171 !important;
  border-color: rgba(248, 113, 113, 0.5) !important;
  letter-spacing: 0;
  text-transform: none;
  font-weight: 600;
}
.danger-btn {
  background: #EF4444 !important;
  color: #fff !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.v-btn:focus-visible { outline: 2px solid #22D3EE; outline-offset: 2px; }

/* ========================================
   STATISTICS
======================================== */

.stat-tile {
  height: 100%;
  padding: 14px 16px;
  background: rgba(17, 25, 45, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 12px;
}
.stat-icon { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 10px; }
.stat-icon .v-icon { color: inherit !important; }
.stat-icon.tone-blue  { background: rgba(59, 130, 246, 0.14); color: #60A5FA; }
.stat-icon.tone-amber { background: rgba(245, 158, 11, 0.14); color: #FBBF24; }
.stat-icon.tone-cyan  { background: rgba(34, 211, 238, 0.12); color: #22D3EE; }
.stat-icon.tone-green { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.stat-icon.tone-red   { background: rgba(248, 113, 113, 0.14); color: #F87171; }
.stat-icon.tone-grey  { background: rgba(148, 163, 184, 0.14); color: #94A3B8; }
.stat-value { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-size: 24px; font-weight: 700; line-height: 1.1; margin-top: 10px; min-height: 26px; }
.stat-label { color: #94A3B8; font-size: 12.5px; margin-top: 3px; }

/* ========================================
   PANEL
======================================== */

.panel-card {
  background: rgba(17, 25, 45, 0.72) !important;
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 14px;
}
.card-head { display: flex; align-items: center; gap: 12px; padding: 16px 20px; }
.card-icon { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 10px; background: rgba(34, 211, 238, 0.12); color: #22D3EE; flex: 0 0 auto; }
.card-icon .v-icon { color: inherit !important; }
.card-title { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-weight: 600; font-size: 16px; }
.card-sub { color: #94A3B8; font-size: 12.5px; margin-top: 2px; }
.count-label { padding: 4px 12px; border-radius: 999px; background: rgba(148, 163, 184, 0.14); color: #CBD5E1; font-size: 12.5px; font-weight: 600; white-space: nowrap; }

.dark-field ::v-deep .v-input__control .v-input__slot {
  background: rgba(255, 255, 255, 0.03) !important;
  border-radius: 8px;
}
.dark-field ::v-deep fieldset { border-color: rgba(148, 163, 184, 0.25) !important; }
.dark-field ::v-deep input,
.dark-field ::v-deep .v-select__selection { color: #F1F5F9 !important; }
.dark-field ::v-deep .v-label { color: #94A3B8 !important; }
.dark-field.v-input--is-focused ::v-deep fieldset { border-color: #22D3EE !important; }
.dark-field ::v-deep .v-icon { color: #64748B !important; }
.dark-field.v-input--is-disabled { opacity: 0.6; }

::v-deep .v-menu__content .v-list { background: #0F1729 !important; }
::v-deep .v-menu__content .v-list-item__title { color: #E2E8F0 !important; }
::v-deep .v-menu__content .v-list-item--active { background: rgba(34, 211, 238, 0.12) !important; }
::v-deep .v-menu__content .v-list-item:hover { background: rgba(255, 255, 255, 0.05) !important; }

/* Quick filters */
.filter-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.filter-tab {
  padding: 6px 14px;
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 999px;
  background: transparent;
  color: #94A3B8;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}
.filter-tab:hover:not(:disabled) { color: #E2E8F0; border-color: rgba(148, 163, 184, 0.45); }
.filter-tab:focus-visible { outline: 2px solid #22D3EE; outline-offset: 2px; }
.filter-tab:disabled { opacity: 0.5; cursor: not-allowed; }
.filter-tab.filter-active { background: rgba(34, 211, 238, 0.14); border-color: rgba(34, 211, 238, 0.5); color: #22D3EE; }

.skeleton-card { background: rgba(255, 255, 255, 0.03) !important; border-radius: 14px; }

.empty-state { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 44px 16px; }
.empty-icon { color: #475569; }
.empty-icon .v-icon { color: inherit !important; }
.empty-state h3 { color: #E2E8F0; font-size: 16px; font-weight: 600; margin-top: 10px; }
.empty-state p { color: #64748B; font-size: 13.5px; margin: 4px 0 16px; }

/* ========================================
   BATCH CARDS
======================================== */

.batch-list { display: flex; flex-direction: column; gap: 14px; }
.batch-card {
  padding: 18px 20px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-left: 3px solid rgba(148, 163, 184, 0.4);
  border-radius: 14px;
}
.batch-card.batch-completed { border-left-color: #34D399; }
.batch-card.batch-failed { border-left-color: #F87171; }
.batch-card.batch-queued,
.batch-card.batch-review_required { border-left-color: #FBBF24; }
.batch-card.batch-importing,
.batch-card.batch-ready,
.batch-card.batch-validating { border-left-color: #22D3EE; }

.batch-header { display: flex; align-items: flex-start; gap: 14px; flex-wrap: wrap; }
.file-icon { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: 48px; height: 48px; border-radius: 12px; background: rgba(139, 92, 246, 0.14); color: #A78BFA; }
.file-icon .v-icon { color: inherit !important; }
.batch-heading { flex: 1 1 260px; min-width: 0; }
.batch-number { color: #64748B; font-size: 11px; font-weight: 700; letter-spacing: 0.8px; }
.batch-filename { color: #F1F5F9; font-size: 15.5px; font-weight: 600; line-height: 1.35; margin-top: 2px; word-break: break-all; }
.batch-meta { display: flex; flex-wrap: wrap; gap: 4px 16px; margin-top: 6px; color: #94A3B8; font-size: 12.5px; }
.batch-meta span { display: inline-flex; align-items: center; gap: 5px; }
.batch-meta .v-icon { color: #64748B !important; }

.status-tag { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 999px; font-size: 12.5px; font-weight: 600; white-space: nowrap; background: rgba(148, 163, 184, 0.14); color: #CBD5E1; border: 1px solid transparent; }
.status-tag .v-icon { color: inherit !important; }
.status-pending     { background: rgba(148, 163, 184, 0.14); color: #CBD5E1; }
.status-validating  { background: rgba(59, 130, 246, 0.14); color: #60A5FA; }
.status-review_required { background: rgba(245, 158, 11, 0.16); color: #FBBF24; }
.status-ready       { background: rgba(34, 211, 238, 0.12); color: #22D3EE; }
.status-completed   { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.status-failed      { background: rgba(248, 113, 113, 0.14); color: #F87171; }
.status-cancelled   { background: rgba(148, 163, 184, 0.14); color: #94A3B8; }

.paper-info { display: flex; align-items: flex-start; gap: 12px; margin-top: 16px; padding: 12px 14px; border-radius: 10px; background: rgba(34, 211, 238, 0.05); border: 1px solid rgba(34, 211, 238, 0.14); }
.paper-title { color: #F1F5F9; font-weight: 600; font-size: 14.5px; }
.paper-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.paper-tags span { padding: 2px 10px; border-radius: 999px; background: rgba(148, 163, 184, 0.14); color: #CBD5E1; font-size: 12px; font-weight: 600; }

.batch-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin-top: 16px; }
.batch-stat { padding: 10px 12px; border: 1px solid rgba(148, 163, 184, 0.12); border-radius: 10px; background: rgba(255, 255, 255, 0.02); }
.batch-stat span { display: block; color: #94A3B8; font-size: 12px; }
.batch-stat strong { display: block; color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-size: 20px; font-weight: 700; margin-top: 2px; font-variant-numeric: tabular-nums; }

.text-green  { color: #34D399 !important; }
.text-red    { color: #F87171 !important; }
.text-cyan   { color: #22D3EE !important; }
.text-violet { color: #A78BFA !important; }

.review-progress { margin-top: 16px; }
.progress-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; color: #94A3B8; font-size: 13px; font-weight: 600; }
.progress-caption { color: #64748B; font-size: 12px; margin-top: 6px; }

.imported-info { display: flex; align-items: center; gap: 8px; color: #34D399; font-size: 13.5px; font-weight: 600; }

.batch-footer { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-top: 16px; padding-top: 14px; border-top: 1px solid rgba(148, 163, 184, 0.12); }
.batch-uuid { display: inline-flex; align-items: center; gap: 6px; min-width: 0; color: #64748B; font-size: 11.5px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.batch-uuid span { word-break: break-all; }
.batch-uuid .v-icon { color: inherit !important; }
.batch-actions { display: flex; gap: 8px; flex-wrap: wrap; }

/* ========================================
   PAGINATION
======================================== */

.pagination-footer { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px; margin-top: 20px; padding-top: 16px; border-top: 1px solid rgba(148, 163, 184, 0.12); }
.pagination-info { color: #94A3B8; font-size: 13px; }
.pagination-controls { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.per-page-select { width: 84px; flex: 0 0 84px; }
.page-nav ::v-deep .v-pagination__item { background: transparent !important; color: #CBD5E1 !important; box-shadow: none; }
.page-nav ::v-deep .v-pagination__item--active { background: #22D3EE !important; color: #0B1120 !important; }
.page-nav ::v-deep .v-pagination__navigation { background: transparent !important; box-shadow: none; }
.page-nav ::v-deep .v-pagination__navigation .v-icon { color: #94A3B8 !important; }

/* ========================================
   DIALOG
======================================== */

.dialog-card { background: #0F1729 !important; border: 1px solid rgba(148, 163, 184, 0.16); border-radius: 14px; }
.dialog-title { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-weight: 700; padding: 20px 24px 8px !important; }
.dialog-text { color: #CBD5E1 !important; font-size: 14.5px; line-height: 1.6; padding: 8px 24px 4px !important; }
.dialog-actions { border-top: 1px solid rgba(148, 163, 184, 0.1); padding: 12px 24px !important; }
.cancel-filename { padding: 8px 12px; border-radius: 8px; background: rgba(255, 255, 255, 0.04); color: #F1F5F9; font-weight: 600; font-size: 13.5px; word-break: break-all; }

/* ========================================
   LIVE IMPORT TRACKING
======================================== */

.live-tracking-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 15px;
  padding: 16px 20px;
  border: 1px solid rgba(34, 211, 238, 0.22);
  background: rgba(6, 182, 212, 0.055);
  border-radius: 14px;
}

.live-tracking-content {
  display: flex;
  align-items: center;
  gap: 14px;
}

.live-tracking-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 43px;
  height: 43px;
  flex-shrink: 0;
  border-radius: 12px;
  background: rgba(6, 182, 212, 0.12);
}

.live-indicator {
  display: block;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #22d3ee;
  box-shadow: 0 0 0 5px rgba(34, 211, 238, 0.1);
  animation: live-pulse 2s infinite;
}

@keyframes live-pulse {
  0%, 100% {
    box-shadow: 0 0 0 4px rgba(34, 211, 238, 0.12);
  }

  50% {
    box-shadow: 0 0 0 9px rgba(34, 211, 238, 0.02);
  }
}

.live-tracking-title {
  color: #67e8f9;
  font-size: 14px;
  font-weight: 700;
}

.live-tracking-sub {
  color: #94a3b8;
  font-size: 12px;
  margin-top: 4px;
}

.live-tracking-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
  font-size: 12px;
  color: #94a3b8;
}

.live-label {
  color: #22d3ee;
  font-weight: 600;
}

/* ========================================
   IMPORT STATUS TAGS
======================================== */

.status-queued {
  color: #fbbf24;
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.24);
}

.status-importing {
  color: #22d3ee;
  background: rgba(6, 182, 212, 0.12);
  border: 1px solid rgba(6, 182, 212, 0.24);
}

.status-queued .v-icon {
  color: #fbbf24 !important;
}

.status-importing .v-icon {
  color: #22d3ee !important;
}

/* ========================================
   DATABASE IMPORT PROGRESS
======================================== */

.database-progress {
  margin-top: 16px;
  padding: 16px;
  background: rgba(6, 182, 212, 0.035);
  border: 1px solid rgba(34, 211, 238, 0.17);
  border-radius: 12px;
}

.database-progress-completed {
  background: rgba(34, 197, 94, 0.035);
  border-color: rgba(34, 197, 94, 0.18);
}

.database-progress-failed {
  background: rgba(239, 68, 68, 0.035);
  border-color: rgba(239, 68, 68, 0.18);
}

.database-progress-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.database-progress-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.database-progress-title {
  font-size: 14px;
  font-weight: 700;
  color: #e2e8f0;
}

.database-progress-message {
  font-size: 12px;
  line-height: 1.6;
  color: #94a3b8;
  margin-top: 3px;
  overflow-wrap: anywhere;
}

.database-progress-value {
  font-size: 25px;
  font-weight: 800;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.import-counter {
  padding: 12px;
  background: rgba(148, 163, 184, 0.045);
  border: 1px solid rgba(148, 163, 184, 0.1);
  border-radius: 10px;
  height: 100%;
}

.import-counter-heading {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: #94a3b8;
}

.import-counter-value {
  margin-top: 8px;
  font-size: 21px;
  font-weight: 750;
  color: #e2e8f0;
  font-variant-numeric: tabular-nums;
}

.import-counter-value span {
  color: #64748b;
  font-size: 15px;
  font-weight: 500;
}

.database-progress-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 13px;
  color: #94a3b8;
  font-size: 11px;
}

@media (max-width: 600px) {
  .batch-card {
    padding: 14px;
  }

  .live-tracking-panel {
    padding: 13px;
  }

  .live-tracking-meta {
    align-items: flex-start;
    width: 100%;
  }

  .database-progress {
    padding: 12px;
  }

  .database-progress-value {
    font-size: 22px;
  }

  .import-counter-value {
    font-size: 19px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .live-indicator {
    animation: none;
  }

  .filter-tab {
    transition: none;
  }
}
</style>
