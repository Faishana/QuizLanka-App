<template>
  <div class="past-paper-import-page">
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <div class="page-eyebrow">
          QUESTION MANAGEMENT
        </div>

        <h1 class="page-title">
          Past paper import
        </h1>

        <p class="page-subtitle">
          Upload, validate and review complete examination
          papers from ZIP packages.
        </p>
      </div>

      <div class="head-actions">
        <v-btn
          outlined
          class="ghost-btn"
          :disabled="busy"
          @click="loadStatistics"
        >
          <v-icon left size="18">
            mdi-refresh
          </v-icon>
          Refresh
        </v-btn>

        <v-btn
          outlined
          class="ghost-btn"
          :disabled="busy"
          @click="goToHistory"
        >
          <v-icon left size="18">
            mdi-history
          </v-icon>
          Import History
        </v-btn>

        <v-btn
          outlined
          class="ghost-btn"
          :disabled="busy"
          @click="goToPastPapers"
        >
          <v-icon left size="18">
            mdi-arrow-left
          </v-icon>
          Past Papers
        </v-btn>
      </div>
    </div>

    <!-- ============ DASHBOARD STATISTICS ============ -->
    <v-row dense class="mb-5">
      <v-col
        v-for="tile in statisticTiles"
        :key="tile.label"
        cols="6"
        md="3"
      >
        <div class="stat-card">
          <div class="stat-card-top">
            <span class="stat-label">
              {{ tile.label }}
            </span>

            <div
              class="stat-icon"
              :class="tile.cls"
            >
              <v-icon size="22">
                {{ tile.icon }}
              </v-icon>
            </div>
          </div>

          <v-skeleton-loader
            v-if="loadingStatistics"
            type="text"
            width="65"
          />

          <div v-else class="stat-value">
            {{ tile.value }}
          </div>

          <div class="stat-description">
            {{ tile.description }}
          </div>
        </div>
      </v-col>
    </v-row>

    <v-alert
      v-if="statisticsError"
      type="warning"
      text
      dense
      class="mb-5"
    >
      Import statistics could not be loaded.

      <v-btn
        small
        text
        :disabled="busy"
        @click="loadStatistics"
      >
        Retry
      </v-btn>
    </v-alert>

    <!-- ============ WORKFLOW ============ -->
    <ol class="workflow mb-6">
      <li
        v-for="(step, index) in workflowSteps"
        :key="step.title"
        class="workflow-step"
        :class="{
          'step-active': currentStep === index + 1,
          'step-done': currentStep > index + 1
        }"
        :aria-current="
          currentStep === index + 1 ? 'step' : null
        "
      >
        <div class="step-number">
          <v-icon
            v-if="currentStep > index + 1"
            size="18"
          >
            mdi-check
          </v-icon>

          <span v-else>
            {{ index + 1 }}
          </span>
        </div>

        <div>
          <div class="step-title">
            {{ step.title }}
          </div>

          <div class="step-sub">
            {{ step.description }}
          </div>
        </div>
      </li>
    </ol>

    <v-row>
      <!-- ============ MAIN UPLOAD PANEL ============ -->
      <v-col cols="12" lg="8">
        <v-card class="panel-card mb-5" flat>
          <div class="card-head">
            <span class="card-icon tone-blue">
              <v-icon size="24">
                mdi-folder-zip-outline
              </v-icon>
            </span>

            <div>
              <div class="card-title">
                Upload past paper package
              </div>

              <div class="card-sub">
                Select a generated ZIP package containing
                questions, answers and image resources.
              </div>
            </div>
          </div>

          <v-card-text class="pt-0">
            <!-- Upload information -->
            <div class="info-box mb-4">
              <v-icon size="22">
                mdi-information-outline
              </v-icon>

              <div>
                <strong>Automatic paper detection</strong>

                <p class="mb-0">
                  Paper information, examination year,
                  medium, questions and images will be
                  extracted automatically from your package.
                </p>
              </div>
            </div>

            <!-- Drop zone -->
            <div
              v-if="!selectedFile"
              class="upload-zone"
              :class="{
                'upload-zone--active': dragging,
                'upload-zone--disabled': busy
              }"
              role="button"
              :tabindex="busy ? -1 : 0"
              :aria-disabled="String(busy)"
              @click="openFilePicker"
              @keyup.enter="openFilePicker"
              @keydown.space.prevent="openFilePicker"
              @dragover.prevent="dragging = !busy"
              @dragleave.prevent="dragging = false"
              @drop.prevent="onFileDrop"
            >
              <div class="upload-icon">
                <v-icon size="42">
                  mdi-cloud-upload-outline
                </v-icon>
              </div>

              <div class="upload-title">
                Drag and drop your ZIP package here
              </div>

              <div class="upload-subtitle">
                or click to browse files
              </div>

              <span class="file-format">
                ZIP · Maximum 50 MB
              </span>
            </div>

            <!-- Selected file -->
            <div v-else class="selected-file">
              <div class="selected-file-icon">
                <v-icon size="34">
                  mdi-folder-zip
                </v-icon>
              </div>

              <div class="selected-file-content">
                <div class="selected-file-name">
                  {{ selectedFile.name }}
                </div>

                <div class="selected-file-size">
                  {{ formatFileSize(selectedFile.size) }}
                  · ZIP package
                </div>
              </div>

              <v-btn
                icon
                :disabled="busy"
                aria-label="Remove ZIP file"
                @click="removeFile"
              >
                <v-icon>
                  mdi-close-circle-outline
                </v-icon>
              </v-btn>
            </div>

            <!-- Hidden file input -->
            <input
              ref="fileInput"
              type="file"
              accept=".zip,application/zip,application/x-zip-compressed"
              class="d-none"
              :disabled="busy"
              @change="onFileSelected"
            >

            <!-- Upload progress -->
            <div
              v-if="uploading"
              class="progress-panel mt-4"
            >
              <div class="progress-heading">
                <strong>
                  {{
                    uploadProgress >= 100
                      ? 'Validating ZIP package...'
                      : 'Uploading ZIP package...'
                  }}
                </strong>

                <span v-if="uploadProgress < 100">
                  {{ uploadProgress }}%
                </span>
              </div>

              <v-progress-linear
                :value="uploadProgress"
                :indeterminate="uploadProgress >= 100"
                color="primary"
                height="8"
                rounded
                class="mt-3"
              />

              <p class="card-sub mt-3 mb-0">
                {{
                  uploadProgress >= 100
                    ? 'Checking metadata, questions, answers and image resources.'
                    : 'Please keep this page open until the upload finishes.'
                }}
              </p>
            </div>

            <!-- Upload error -->
            <v-alert
              v-if="uploadError"
              type="error"
              text
              class="mt-4 mb-0"
            >
              <strong>Unable to process package</strong>

              <div class="mt-1">
                {{ uploadError }}
              </div>

              <v-btn
                v-if="failedBatchId"
                small
                outlined
                class="mt-3"
                @click="goToHistory"
              >
                View failed batch #{{ failedBatchId }}
              </v-btn>
            </v-alert>

            <!-- Upload actions -->
            <div class="upload-actions mt-5">
              <v-btn
                text
                class="ghost-btn"
                :disabled="busy || !selectedFile"
                @click="removeFile"
              >
                Clear file
              </v-btn>

              <v-spacer />

              <v-btn
                depressed
                class="primary-btn"
                :loading="uploading"
                :disabled="!canUpload"
                @click="uploadPackage"
              >
                <v-icon left size="19">
                  mdi-cloud-upload-outline
                </v-icon>

                Upload &amp; Validate
              </v-btn>
            </div>
          </v-card-text>
        </v-card>

        <!-- ============ DUPLICATE PACKAGE ============ -->
        <v-card
          v-if="duplicateBatch"
          class="panel-card duplicate-card mb-5"
          flat
        >
          <div class="card-head">
            <span class="card-icon tone-amber">
              <v-icon size="24">
                mdi-file-alert-outline
              </v-icon>
            </span>

            <div>
              <div class="card-title">
                Package already uploaded
              </div>

              <div class="card-sub">
                This ZIP file already belongs to an
                existing import batch.
              </div>
            </div>
          </div>

          <v-card-text class="pt-0">
            <div class="detail-grid">
              <div class="detail-item">
                <span>Batch ID</span>

                <strong>
                  #{{ duplicateBatch.batch_id }}
                </strong>
              </div>

              <div class="detail-item">
                <span>Status</span>

                <strong>
                  {{ statusLabel(duplicateBatch.status) }}
                </strong>
              </div>

              <div class="detail-item detail-full">
                <span>Original filename</span>

                <strong>
                  {{ duplicateBatch.original_filename }}
                </strong>
              </div>
            </div>

            <div class="upload-actions mt-4">
              <v-btn
                outlined
                class="ghost-btn"
                :disabled="busy"
                @click="removeFile"
              >
                Choose another file
              </v-btn>

              <v-spacer />

              <v-btn
                v-if="duplicateBatch.can_edit"
                depressed
                class="primary-btn"
                :disabled="busy"
                @click="continueImport(duplicateBatch.batch_id)"
              >
                Continue existing import

                <v-icon right size="18">
                  mdi-arrow-right
                </v-icon>
              </v-btn>

              <v-btn
                v-else
                depressed
                class="primary-btn"
                :disabled="busy"
                @click="goToHistory"
              >
                View import history
              </v-btn>
            </div>
          </v-card-text>
        </v-card>

        <!-- ============ SUCCESSFUL PACKAGE PREVIEW ============ -->
        <v-card
          v-if="previewData"
          ref="previewCard"
          class="panel-card mb-5"
          flat
        >
          <div class="card-head">
            <span class="card-icon tone-green">
              <v-icon size="24">
                mdi-file-check-outline
              </v-icon>
            </span>

            <div class="flex-grow-1">
              <div class="card-title">
                Package processed successfully
              </div>

              <div class="card-sub">
                Batch #{{ previewData.id }} ·
                {{ previewData.original_filename }}
              </div>
            </div>

            <span class="status-tag">
              {{ statusLabel(previewData.status) }}
            </span>
          </div>

          <v-card-text class="pt-0">
            <!-- Detected paper title -->
            <div class="paper-title-panel mb-4">
              <v-icon size="30">
                mdi-file-document-outline
              </v-icon>

              <div>
                <div class="paper-title-label">
                  DETECTED EXAMINATION PAPER
                </div>

                <div class="paper-title">
                  {{ metadata.title || 'Untitled past paper' }}
                </div>

                <div class="card-sub mt-1">
                  {{ metadata.paper_code || 'No paper code' }}
                </div>
              </div>
            </div>

            <!-- Question statistics -->
            <v-row dense>
              <v-col
                v-for="tile in previewTiles"
                :key="tile.label"
                cols="6"
                sm="4"
              >
                <div class="preview-tile">
                  <v-icon
                    size="22"
                    :color="tile.color"
                  >
                    {{ tile.icon }}
                  </v-icon>

                  <div class="preview-tile-value">
                    {{ tile.value }}
                  </div>

                  <div class="stat-label">
                    {{ tile.label }}
                  </div>
                </div>
              </v-col>
            </v-row>

            <!-- Detected metadata -->
            <h3 class="group-title mt-5 mb-3">
              Detected paper information
            </h3>

            <div class="detail-grid">
              <div
                v-for="item in metadataItems"
                :key="item.label"
                class="detail-item"
              >
                <span>{{ item.label }}</span>

                <strong>{{ item.value }}</strong>
              </div>
            </div>

            <!-- Instructions -->
            <div
              v-if="metadata.instructions"
              class="instructions-box mt-4"
            >
              <strong>Paper instructions</strong>

              <div class="instructions-text mt-2">
                {{ metadata.instructions }}
              </div>
            </div>

            <!-- Invalid questions -->
            <v-alert
              v-if="previewStatistics.invalid_questions > 0"
              type="error"
              text
              dense
              class="mt-4 mb-0"
            >
              {{ previewStatistics.invalid_questions }}
              questions require corrections.

              All questions must be valid before the
              paper can be imported.
            </v-alert>

            <!-- Global validation errors -->
            <v-alert
              v-if="validationErrors.length"
              type="error"
              text
              dense
              class="mt-4 mb-0"
            >
              <strong>Package validation errors</strong>

              <div
                v-for="(error, index) in validationErrors"
                :key="index"
                class="mt-1"
              >
                {{ error }}
              </div>
            </v-alert>

            <!-- Answer exceptions -->
            <div
              v-if="answerExceptionCount"
              class="exception-notice mt-4"
            >
              <v-icon size="24">
                mdi-alert-circle-outline
              </v-icon>

              <div>
                <strong>
                  {{ answerExceptionCount }}
                  answer exception(s) detected
                </strong>

                <div class="card-sub mt-1">
                  Some questions may have multiple
                  accepted answers or special marking
                  instructions. Review them before import.
                </div>
              </div>
            </div>

            <!-- Review information -->
            <div class="info-box mt-4">
              <v-icon size="23">
                mdi-clipboard-check-outline
              </v-icon>

              <div>
                <strong>Manual review required</strong>

                <p class="mb-0">
                  Review the paper information, question
                  text, answer options and images before
                  checking import readiness.
                </p>
              </div>
            </div>

            <!-- Continue -->
            <div class="preview-footer mt-5">
              <div>
                <div class="footer-title">
                  Continue to paper configuration
                </div>

                <div class="card-sub">
                  Your import batch has been saved.
                </div>
              </div>

              <v-btn
                depressed
                class="primary-btn"
                :disabled="busy || !previewData.can_edit"
                @click="continueImport(previewData.id)"
              >
                Configure &amp; Review

                <v-icon right size="18">
                  mdi-arrow-right
                </v-icon>
              </v-btn>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- ============ SIDEBAR ============ -->
      <v-col cols="12" lg="4">
        <!-- Package structure -->
        <v-card class="panel-card mb-5" flat>
          <div class="card-head">
            <span class="card-icon tone-violet">
              <v-icon size="23">
                mdi-file-tree-outline
              </v-icon>
            </span>

            <div>
              <div class="card-title">
                Package structure
              </div>

              <div class="card-sub">
                Required files inside your ZIP.
              </div>
            </div>
          </div>

          <v-card-text class="pt-0">
            <div class="package-tree">
              <div class="package-root">
                <v-icon size="23">
                  mdi-folder-zip-outline
                </v-icon>

                <strong>past_paper.zip</strong>
              </div>

              <div
                v-for="file in packageFiles"
                :key="file.name"
                class="package-file"
              >
                <v-icon
                  size="21"
                  :color="file.color"
                >
                  {{ file.icon }}
                </v-icon>

                <div class="package-file-content">
                  <strong>{{ file.name }}</strong>

                  <span>{{ file.description }}</span>
                </div>
              </div>
            </div>
          </v-card-text>
        </v-card>

        <!-- Import guidelines -->
        <v-card class="panel-card mb-5" flat>
          <div class="card-head">
            <span class="card-icon tone-green">
              <v-icon size="23">
                mdi-shield-check-outline
              </v-icon>
            </span>

            <div>
              <div class="card-title">
                Import guidelines
              </div>

              <div class="card-sub">
                Before uploading your package.
              </div>
            </div>
          </div>

          <v-card-text class="pt-0">
            <div
              v-for="guideline in importGuidelines"
              :key="guideline"
              class="guideline-item"
            >
              <v-icon size="18" color="success">
                mdi-check-circle-outline
              </v-icon>

              <span>{{ guideline }}</span>
            </div>
          </v-card-text>
        </v-card>

        <!-- Supported examination types -->
        <v-card class="panel-card" flat>
          <div class="card-head">
            <span class="card-icon tone-cyan">
              <v-icon size="23">
                mdi-school-outline
              </v-icon>
            </span>

            <div>
              <div class="card-title">
                Supported examinations
              </div>
            </div>
          </div>

          <v-card-text class="pt-0">
            <div
              v-for="exam in supportedExams"
              :key="exam.title"
              class="exam-item"
            >
              <div>
                <strong>{{ exam.title }}</strong>

                <div class="card-sub">
                  {{ exam.description }}
                </div>
              </div>

              <span class="option-count">
                {{ exam.options }}
              </span>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- ============ FEEDBACK ============ -->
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
const API_BASE = '/admin/past-paper-imports'

const MAX_FILE_SIZE = 50 * 1024 * 1024

const emptyStatistics = () => ({
  total_batches: 0,
  pending: 0,
  validating: 0,
  review_required: 0,
  ready: 0,
  importing: 0,
  completed: 0,
  failed: 0,
  cancelled: 0,
  imported_questions: 0
})

const emptyPreviewStatistics = () => ({
  total_questions: 0,
  total_images: 0,
  valid_questions: 0,
  invalid_questions: 0,
  review_required_questions: 0,
  reviewed_questions: 0,
  imported_questions: 0
})

export default {
  middleware: 'auth',

  data () {
    return {
      // Loading states
      loadingStatistics: false,
      statisticsError: false,
      uploading: false,
      uploadProgress: 0,

      // File selection
      selectedFile: null,
      dragging: false,

      // API responses
      statistics: emptyStatistics(),
      previewData: null,
      duplicateBatch: null,

      // Error information
      uploadError: '',
      failedBatchId: null,

      // Notifications
      snack: {
        show: false,
        text: '',
        color: 'success'
      },

      workflowSteps: [
        {
          title: 'Upload package',
          description: 'Extract and validate ZIP'
        },
        {
          title: 'Configure paper',
          description: 'Assign examination details'
        },
        {
          title: 'Review questions',
          description: 'Verify answers and images'
        },
        {
          title: 'Check readiness',
          description: 'Final validation'
        }
      ],

      packageFiles: [
        {
          name: 'paper_metadata.json',
          description: 'Paper information and instructions',
          icon: 'mdi-code-json',
          color: 'blue'
        },
        {
          name: 'questions.json',
          description: 'Questions, options and answers',
          icon: 'mdi-code-json',
          color: 'blue'
        },
        {
          name: 'image_manifest.json',
          description: 'Question and option image mappings',
          icon: 'mdi-code-json',
          color: 'blue'
        },
        {
          name: 'answer_exceptions.json',
          description: 'Special accepted answer rules',
          icon: 'mdi-code-json',
          color: 'orange'
        },
        {
          name: 'validation_report.json',
          description: 'Source validation information',
          icon: 'mdi-code-json',
          color: 'green'
        },
        {
          name: 'images/',
          description: 'Image resources, when required',
          icon: 'mdi-folder-image',
          color: 'purple'
        }
      ],

      importGuidelines: [
        'Upload a ZIP package, not a PDF or Excel file.',
        'Maximum ZIP package size is 50 MB.',
        'All five required JSON files must be present.',
        'Keep the original package filenames unchanged.',
        'Image paths must match the image manifest.',
        'Supported images: JPG, JPEG, PNG and WebP.',
        'A/L questions require five answer options.',
        'Other examinations require four answer options.',
        'Multiple accepted answers are supported.',
        'All questions must be valid and reviewed.',
        'Duplicate ZIP packages cannot create another active batch.'
      ],

      supportedExams: [
        {
          title: 'G.C.E. Advanced Level',
          description: 'A/L examination papers',
          options: 'A–E'
        },
        {
          title: 'G.C.E. Ordinary Level',
          description: 'O/L examination papers',
          options: 'A–D'
        },
        {
          title: 'Grade 5 Scholarship',
          description: 'Scholarship examination',
          options: 'A–D'
        },
        {
          title: 'Primary education',
          description: 'Primary school examination papers',
          options: 'A–D'
        },
        {
          title: 'Government examinations',
          description: 'Competitive and recruitment exams',
          options: 'A–D'
        }
      ]
    }
  },

  computed: {
    /* =========================
       GENERAL STATES
    ========================== */

    busy () {
      return this.uploading
    },

    currentStep () {
      return this.previewData ? 2 : 1
    },

    canUpload () {
      return Boolean(
        this.selectedFile &&
        !this.busy &&
        !this.previewData &&
        !this.duplicateBatch
      )
    },

    /* =========================
       DASHBOARD STATISTICS
    ========================== */

    statisticTiles () {
      return [
        {
          label: 'Total batches',
          value: this.statValue('total_batches'),
          description: 'All uploaded packages',
          icon: 'mdi-layers-outline',
          cls: 'tone-blue'
        },
        {
          label: 'Awaiting review',
          value: this.statValue('review_required'),
          description: 'Packages requiring review',
          icon: 'mdi-clipboard-text-clock-outline',
          cls: 'tone-amber'
        },
        {
          label: 'Ready to import',
          value: this.statValue('ready'),
          description: 'Passed readiness validation',
          icon: 'mdi-shield-check-outline',
          cls: 'tone-green'
        },
        {
          label: 'Completed',
          value: this.statValue('completed'),
          description: 'Successfully imported batches',
          icon: 'mdi-check-decagram-outline',
          cls: 'tone-violet'
        }
      ]
    },

    /* =========================
       PREVIEW DATA
    ========================== */

    metadata () {
      return this.previewData &&
        this.previewData.metadata
        ? this.previewData.metadata
        : {}
    },

    previewStatistics () {
      return {
        ...emptyPreviewStatistics(),

        ...(
          this.previewData &&
          this.previewData.statistics
            ? this.previewData.statistics
            : {}
        )
      }
    },

    answerExceptionCount () {
      const exceptions = this.previewData
        ? this.previewData.answer_exceptions
        : null

      return Array.isArray(exceptions)
        ? exceptions.length
        : 0
    },

    validationErrors () {
      const report = this.previewData
        ? this.previewData.validation_report
        : null

      const validation = report
        ? report.import_validation
        : null

      return validation &&
        Array.isArray(validation.errors)
        ? validation.errors
        : []
    },

    previewTiles () {
      const s = this.previewStatistics

      return [
        {
          label: 'Total questions',
          value: s.total_questions,
          icon: 'mdi-format-list-numbered',
          color: 'blue'
        },
        {
          label: 'Valid questions',
          value: s.valid_questions,
          icon: 'mdi-check-circle-outline',
          color: 'success'
        },
        {
          label: 'Invalid questions',
          value: s.invalid_questions,
          icon: 'mdi-alert-circle-outline',
          color: 'error'
        },
        {
          label: 'Total images',
          value: s.total_images,
          icon: 'mdi-image-multiple-outline',
          color: 'purple'
        },
        {
          label: 'Review required',
          value: s.review_required_questions,
          icon: 'mdi-clipboard-alert-outline',
          color: 'orange'
        },
        {
          label: 'Reviewed questions',
          value: s.reviewed_questions,
          icon: 'mdi-clipboard-check-outline',
          color: 'teal'
        }
      ]
    },

    metadataItems () {
      const m = this.metadata

      return [
        {
          label: 'Examination category',
          value: m.examination_category_label ||
            this.categoryLabel(m.examination_category)
        },
        {
          label: 'Subject',
          value: m.subject || '—'
        },
        {
          label: 'Examination year',
          value: m.year || '—'
        },
        {
          label: 'Medium',
          value: this.mediumLabel(m.medium)
        },
        {
          label: 'Paper number',
          value: this.paperNumberLabel(m.paper_number)
        },
        {
          label: 'Paper code',
          value: m.paper_code || '—'
        },
        {
          label: 'Time limit',
          value: m.time_limit_minutes != null
            ? `${m.time_limit_minutes} minutes`
            : '—'
        },
        {
          label: 'Expected questions',
          value: m.expected_question_count != null
            ? m.expected_question_count
            : '—'
        },
        {
          label: 'Options per question',
          value: m.options_per_question != null
            ? m.options_per_question
            : '—'
        },
        {
          label: 'Answer exceptions',
          value: this.answerExceptionCount
        }
      ]
    }
  },

  async mounted () {
    await this.loadStatistics()
  },

  beforeRouteLeave (to, from, next) {
    if (this.busy) {
      this.notify(
        'Please wait until the ZIP package finishes processing.',
        'warning'
      )

      next(false)
      return
    }

    next()
  },

  methods: {
    /* =========================
       LOAD DASHBOARD STATISTICS
    ========================== */

    async loadStatistics () {
      if (this.loadingStatistics) {
        return
      }

      this.loadingStatistics = true
      this.statisticsError = false

      try {
        const response = await this.$axios.$get(
          `${API_BASE}/statistics`
        )

        const data = response && response.data
          ? response.data
          : response

        if (!data || data.total_batches == null) {
          throw new Error(
            'Invalid statistics response.'
          )
        }

        this.statistics = {
          ...emptyStatistics(),
          ...data
        }
      } catch (error) {
        this.statisticsError = true

        this.handleApiError(
          error,
          'Unable to load import statistics.'
        )
      } finally {
        this.loadingStatistics = false
      }
    },

    statValue (key) {
      if (this.statisticsError) {
        return '—'
      }

      return Number(this.statistics[key] || 0)
    },

    /* =========================
       FILE SELECTION
    ========================== */

    openFilePicker () {
      if (this.busy) {
        return
      }

      if (this.$refs.fileInput) {
        this.$refs.fileInput.click()
      }
    },

    onFileSelected (event) {
      const input = event.target

      const file = input.files &&
        input.files[0]

      if (file) {
        this.setSelectedFile(file)
      }

      input.value = ''
    },

    onFileDrop (event) {
      this.dragging = false

      if (this.busy) {
        return
      }

      const files = event.dataTransfer &&
        event.dataTransfer.files

      if (!files || !files.length) {
        return
      }

      if (files.length !== 1) {
        this.notify(
          'Please select only one ZIP package.',
          'error'
        )

        return
      }

      this.setSelectedFile(files[0])
    },

    setSelectedFile (file) {
      if (this.busy || !file) {
        return
      }

      if (!/\.zip$/i.test(file.name)) {
        this.notify(
          'Please select a valid ZIP package.',
          'error'
        )

        return
      }

      if (!file.size) {
        this.notify(
          'The selected ZIP package is empty.',
          'error'
        )

        return
      }

      if (file.size > MAX_FILE_SIZE) {
        this.notify(
          'ZIP package size must not exceed 50 MB.',
          'error'
        )

        return
      }

      this.resetPreviewState()

      this.selectedFile = file

      this.notify(
        'ZIP package selected successfully.'
      )
    },

    removeFile () {
      if (this.busy) {
        return
      }

      this.selectedFile = null
      this.dragging = false

      this.resetPreviewState()

      if (this.$refs.fileInput) {
        this.$refs.fileInput.value = ''
      }
    },

    resetPreviewState () {
      this.previewData = null
      this.duplicateBatch = null
      this.uploadError = ''
      this.failedBatchId = null
      this.uploadProgress = 0
    },

    /* =========================
       UPLOAD ZIP PACKAGE
    ========================== */

    async uploadPackage () {
      if (!this.canUpload) {
        return
      }

      const file = this.selectedFile

      const formData = new FormData()

      formData.append(
        'file',
        file,
        file.name
      )

      this.resetPreviewState()

      this.uploading = true

      try {
        const response = await this.$axios.$post(
          `${API_BASE}/preview`,
          formData,
          {
            // ZIP extraction and image validation
            // may take longer than normal API requests.
            timeout: 300000,

            onUploadProgress: (event) => {
              if (!event.total) {
                return
              }

              this.uploadProgress = Math.min(
                100,
                Math.round(
                  (event.loaded * 100) / event.total
                )
              )
            }
          }
        )

        const data = response
          ? response.data
          : null

        if (
          !data ||
          !data.id ||
          !data.metadata ||
          !data.statistics ||
          !Array.isArray(data.questions)
        ) {
          throw new Error(
            'Invalid ZIP preview response.'
          )
        }

        if (
          !['review_required', 'ready']
            .includes(data.status)
        ) {
          throw new Error(
            data.error_message ||
            'Unexpected import batch status.'
          )
        }

        this.previewData = data

        this.uploadProgress = 100

        const total = Number(
          data.statistics.total_questions || 0
        )

        const images = Number(
          data.statistics.total_images || 0
        )

        const invalid = Number(
          data.statistics.invalid_questions || 0
        )

        this.notify(
          `${total} questions and ${images} images detected.`,
          invalid > 0 ? 'warning' : 'success'
        )

        this.$nextTick(() => {
          const card = this.$refs.previewCard

          if (card && card.$el) {
            card.$el.scrollIntoView({
              behavior: 'smooth',
              block: 'start'
            })
          }
        })
      } catch (error) {
        this.handleUploadError(error)
      } finally {
        this.uploading = false
        this.dragging = false

        await this.loadStatistics()
      }
    },

    /* =========================
       UPLOAD ERROR HANDLING
    ========================== */

    handleUploadError (error) {
      const response = error && error.response
        ? error.response
        : null

      const data = response && response.data
        ? response.data
        : null

      // Existing package detected by SHA-256.
      if (
        data &&
        data.error_code === 'DUPLICATE_ZIP_UPLOAD' &&
        data.data &&
        data.data.batch_id
      ) {
        this.duplicateBatch = data.data

        this.uploadError = ''

        this.notify(
          data.message ||
          'This ZIP package has already been uploaded.',
          'warning'
        )

        return
      }

      // Failed ZIP validation batch.
      if (
        data &&
        data.data &&
        data.data.status === 'failed'
      ) {
        this.failedBatchId = data.data.id || null

        this.uploadError =
          data.data.error_message ||
          data.message ||
          'ZIP package validation failed.'

        this.notify(
          this.uploadError,
          'error'
        )

        return
      }

      if (
        response &&
        response.status === 413
      ) {
        this.uploadError =
          'The ZIP package exceeds the server upload limit.'

        this.notify(
          this.uploadError,
          'error'
        )

        return
      }

      // The server may have created a batch before
      // a timeout or network failure occurred.
      if (
        !response ||
        response.status >= 500
      ) {
        this.uploadError =
          'The upload result could not be verified. ' +
          'Check Import History before retrying this package.'

        this.notify(
          this.uploadError,
          'warning'
        )

        return
      }

      this.uploadError = this.getApiErrorMessage(
        error,
        'Unable to upload the ZIP package.'
      )

      this.notify(
        this.uploadError,
        'error'
      )
    },

    /* =========================
       NAVIGATION
    ========================== */

    continueImport (batchId) {
      const id = Number(batchId)

      if (
        this.busy ||
        !Number.isInteger(id) ||
        id <= 0
      ) {
        return
      }

      this.$router.push({
        path: '/questions/past-paper-import-review',

        query: {
          batch_id: String(id)
        }
      })
    },

    goToHistory () {
      if (this.busy) {
        return
      }

      this.$router.push(
        '/past-papers/past-paper-import-history'
      )
    },

    goToPastPapers () {
      if (this.busy) {
        return
      }

      this.$router.push(
        '/past-papers/past-paper-questions'
      )
    },

    /* =========================
       DISPLAY HELPERS
    ========================== */

    formatFileSize (bytes) {
      const size = Number(bytes) || 0

      if (size < 1024) {
        return `${size} B`
      }

      if (size < 1024 * 1024) {
        return `${(size / 1024).toFixed(1)} KB`
      }

      return `${(size / (1024 * 1024)).toFixed(2)} MB`
    },

    statusLabel (status) {
      const labels = {
        pending: 'Pending',
        validating: 'Validating',
        review_required: 'Review required',
        ready: 'Ready to import',
        importing: 'Importing',
        completed: 'Completed',
        failed: 'Failed',
        cancelled: 'Cancelled'
      }

      return labels[status] || status || 'Unknown'
    },

    categoryLabel (category) {
      const labels = {
        primary: 'Primary education',
        scholarship: 'Grade 5 Scholarship',
        ol: 'G.C.E. Ordinary Level',
        al: 'G.C.E. Advanced Level',
        gov: 'Government examination'
      }

      return labels[category] || category || '—'
    },

    mediumLabel (medium) {
      const labels = {
        si: 'Sinhala Medium',
        en: 'English Medium',
        ta: 'Tamil Medium'
      }

      return labels[medium] || medium || '—'
    },

    paperNumberLabel (number) {
      const labels = {
        1: 'Paper I',
        2: 'Paper II',
        3: 'Paper III',
        4: 'Paper IV'
      }

      if (number == null) {
        return '—'
      }

      return labels[number] || `Paper ${number}`
    },

    /* =========================
       NOTIFICATIONS
    ========================== */

    notify (text, color = 'success') {
      this.snack = {
        show: true,
        text,
        color
      }
    },

    getApiErrorMessage (error, defaultMessage) {
      const response = error && error.response
        ? error.response
        : null

      const data = response && response.data
        ? response.data
        : null

      if (
        response &&
        response.status === 422 &&
        data &&
        data.errors
      ) {
        const messages = Object.values(data.errors)
          .reduce((all, item) => {
            return all.concat(item)
          }, [])

        return messages.join(' ') ||
          data.message ||
          defaultMessage
      }

      if (response && response.status === 401) {
        return 'Your session has expired. Please sign in again.'
      }

      if (response && response.status === 403) {
        return 'You do not have permission to manage past paper imports.'
      }

      if (response && response.status === 429) {
        return 'Too many requests. Please wait and try again.'
      }

      return (
        (data && data.message) ||
        (!response && error && error.message) ||
        defaultMessage
      )
    },

    handleApiError (error, defaultMessage) {
      this.notify(
        this.getApiErrorMessage(
          error,
          defaultMessage
        ),
        'error'
      )
    }
  }
}
</script>

<style scoped>
.past-paper-import-page {
  --panel: #111827;
  --surface: #172033;
  --border: #283548;
  --heading: #f1f5f9;
  --muted: #94a3b8;
  --blue: #60a5fa;
  --green: #34d399;
  --amber: #fbbf24;
  --violet: #a78bfa;

  color: var(--heading);
  padding-bottom: 32px;
}

/* =========================
   PAGE HEADER
========================== */

.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 20px;
}

.page-eyebrow {
  color: var(--blue);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 2px;
  margin-bottom: 7px;
}

.page-title {
  color: var(--heading);
  font-size: 30px;
  font-weight: 750;
  line-height: 1.25;
  letter-spacing: -0.8px;
}

.page-subtitle {
  color: var(--muted);
  font-size: 13px;
  margin-top: 8px;
  margin-bottom: 0;
  line-height: 1.7;
}

.head-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
}

/* =========================
   BUTTONS
========================== */

.ghost-btn {
  color: #cbd5e1 !important;
  border-color: var(--border) !important;
  border-radius: 9px !important;
  text-transform: none !important;
  font-weight: 600 !important;
  letter-spacing: 0 !important;
}

.primary-btn {
  background: #2563eb !important;
  color: #fff !important;
  border-radius: 9px !important;
  text-transform: none !important;
  font-weight: 650 !important;
  letter-spacing: 0 !important;
  min-height: 40px !important;
  padding: 0 18px !important;
}

.primary-btn:hover {
  background: #1d4ed8 !important;
}

.primary-btn.v-btn--disabled {
  background: #253248 !important;
  color: #718096 !important;
}

/* =========================
   STATISTICS
========================== */

.stat-card {
  height: 100%;
  padding: 18px;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 13px;
}

.stat-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.stat-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--muted);
}

.stat-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 11px;
  flex-shrink: 0;
}

.stat-value {
  color: var(--heading);
  font-size: 30px;
  font-weight: 750;
  line-height: 1.3;
  margin-top: 8px;
}

.stat-description {
  color: var(--muted);
  font-size: 11px;
  margin-top: 5px;
}

/* =========================
   ICON COLORS
========================== */

.tone-blue {
  background: rgba(59, 130, 246, 0.13);
  color: #60a5fa;
}

.tone-green {
  background: rgba(16, 185, 129, 0.12);
  color: #34d399;
}

.tone-amber {
  background: rgba(245, 158, 11, 0.12);
  color: #fbbf24;
}

.tone-violet {
  background: rgba(139, 92, 246, 0.13);
  color: #a78bfa;
}

.tone-cyan {
  background: rgba(6, 182, 212, 0.12);
  color: #22d3ee;
}

.stat-icon .v-icon,
.card-icon .v-icon {
  color: inherit !important;
}

/* =========================
   WORKFLOW
========================== */

.workflow {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  padding: 0;
  list-style: none;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 13px;
  overflow: hidden;
}

.workflow-step {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px;
  position: relative;
  border-right: 1px solid var(--border);
}

.workflow-step:last-child {
  border-right: 0;
}

.step-number {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #202c3e;
  color: var(--muted);
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
}

.step-title {
  color: #cbd5e1;
  font-size: 13px;
  font-weight: 650;
}

.step-sub {
  color: var(--muted);
  font-size: 11px;
  margin-top: 3px;
}

.step-active {
  background: rgba(37, 99, 235, 0.08);
}

.step-active .step-number {
  background: #2563eb;
  color: #fff;
}

.step-active .step-title {
  color: #93c5fd;
}

.step-done .step-number {
  background: rgba(16, 185, 129, 0.15);
  color: var(--green);
}

.step-done .step-number .v-icon {
  color: var(--green) !important;
}

/* =========================
   PANEL CARDS
========================== */

.panel-card {
  background: var(--panel) !important;
  border: 1px solid var(--border) !important;
  border-radius: 14px !important;
  color: var(--heading) !important;
  overflow: hidden;
}

.panel-card .v-card__text {
  padding: 20px;
  color: var(--heading);
}

.card-head {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 20px;
}

.card-icon {
  width: 44px;
  height: 44px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.card-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--heading);
}

.card-sub {
  font-size: 12px;
  color: var(--muted);
  line-height: 1.6;
  margin-top: 3px;
}

.group-title {
  color: var(--heading);
  font-size: 14px;
  font-weight: 650;
}

/* =========================
   INFORMATION BOXES
========================== */

.info-box {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  border: 1px solid rgba(59, 130, 246, 0.22);
  background: rgba(59, 130, 246, 0.07);
  border-radius: 10px;
}

.info-box .v-icon {
  color: var(--blue) !important;
}

.info-box strong {
  color: #bfdbfe;
  font-size: 13px;
}

.info-box p {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.7;
  margin-top: 4px;
}

/* =========================
   UPLOAD DROP ZONE
========================== */

.upload-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 40px 20px;
  min-height: 250px;
  border: 2px dashed #34465f;
  border-radius: 13px;
  background: #131e30;
  cursor: pointer;
  transition: all 0.2s ease;
}

.upload-zone:hover,
.upload-zone--active {
  background: rgba(37, 99, 235, 0.09);
  border-color: #60a5fa;
}

.upload-zone:focus-visible {
  outline: 2px solid #60a5fa;
  outline-offset: 3px;
}

.upload-zone--disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.upload-icon {
  width: 78px;
  height: 78px;
  background: rgba(59, 130, 246, 0.12);
  border-radius: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
}

.upload-icon .v-icon {
  color: var(--blue) !important;
}

.upload-title {
  font-size: 16px;
  font-weight: 650;
  color: var(--heading);
}

.upload-subtitle {
  font-size: 13px;
  color: var(--muted);
  margin-top: 6px;
}

.file-format {
  background: #202d40;
  border: 1px solid #344155;
  color: #a5b4c7;
  border-radius: 6px;
  padding: 6px 11px;
  font-size: 11px;
  margin-top: 16px;
}

/* =========================
   SELECTED FILE
========================== */

.selected-file {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
}

.selected-file-icon {
  width: 58px;
  height: 58px;
  border-radius: 12px;
  background: rgba(59, 130, 246, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.selected-file-icon .v-icon {
  color: var(--blue) !important;
}

.selected-file-content {
  flex: 1;
  min-width: 0;
}

.selected-file-name {
  font-size: 14px;
  color: var(--heading);
  font-weight: 650;
  overflow-wrap: anywhere;
}

.selected-file-size {
  color: var(--muted);
  font-size: 12px;
  margin-top: 5px;
}

.selected-file .v-btn {
  color: var(--muted);
}

.upload-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

/* =========================
   UPLOAD PROGRESS
========================== */

.progress-panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 16px;
}

.progress-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
}

.progress-heading span {
  color: var(--blue);
  font-weight: 700;
}

/* =========================
   DUPLICATE PACKAGE
========================== */

.duplicate-card {
  border-color: rgba(245, 158, 11, 0.35) !important;
}

/* =========================
   PAPER PREVIEW
========================== */

.paper-title-panel {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 18px;
  border-radius: 11px;
  background: rgba(59, 130, 246, 0.08);
  border: 1px solid rgba(59, 130, 246, 0.2);
}

.paper-title-panel .v-icon {
  color: var(--blue) !important;
}

.paper-title-label {
  color: var(--blue);
  font-size: 9px;
  font-weight: 750;
  letter-spacing: 1.4px;
  margin-bottom: 5px;
}

.paper-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--heading);
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.status-tag {
  color: var(--amber);
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.2);
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 650;
  white-space: nowrap;
}

.preview-tile {
  height: 100%;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 15px;
}

.preview-tile-value {
  font-size: 25px;
  font-weight: 750;
  color: var(--heading);
  margin-top: 8px;
  margin-bottom: 3px;
}

/* =========================
   PAPER METADATA
========================== */

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 13px;
  min-width: 0;
}

.detail-item span {
  font-size: 11px;
  color: var(--muted);
}

.detail-item strong {
  font-size: 13px;
  font-weight: 600;
  color: var(--heading);
  overflow-wrap: anywhere;
}

.detail-full {
  grid-column: 1 / -1;
}

.instructions-box {
  padding: 16px;
  border-radius: 9px;
  background: var(--surface);
  border: 1px solid var(--border);
  font-size: 13px;
}

.instructions-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: #cbd5e1;
  line-height: 1.8;
}

.exception-notice {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 15px;
  border: 1px solid rgba(245, 158, 11, 0.22);
  background: rgba(245, 158, 11, 0.07);
  border-radius: 10px;
}

.exception-notice strong {
  font-size: 13px;
  color: var(--amber);
}

.exception-notice .v-icon {
  color: var(--amber) !important;
}

.preview-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 15px;
  padding-top: 18px;
  border-top: 1px solid var(--border);
}

.footer-title {
  color: var(--heading);
  font-size: 14px;
  font-weight: 650;
}

/* =========================
   PACKAGE STRUCTURE
========================== */

.package-tree {
  padding: 14px;
  background: #0d1523;
  border: 1px solid var(--border);
  border-radius: 10px;
}

.package-root {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--border);
}

.package-root .v-icon {
  color: var(--blue) !important;
}

.package-file {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px 0 4px 14px;
  margin-left: 9px;
  border-left: 1px solid #334155;
}

.package-file-content {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.package-file-content strong {
  color: #dbeafe;
  font-size: 11px;
  font-weight: 550;
  font-family: monospace;
  overflow-wrap: anywhere;
}

.package-file-content span {
  color: var(--muted);
  font-size: 10px;
  line-height: 1.5;
}

/* =========================
   GUIDELINES
========================== */

.guideline-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  color: #cbd5e1;
  font-size: 12px;
  line-height: 1.7;
  margin-bottom: 13px;
}

.guideline-item:last-child {
  margin-bottom: 0;
}

.guideline-item .v-icon {
  flex-shrink: 0;
  margin-top: 1px;
}

/* =========================
   SUPPORTED EXAMINATIONS
========================== */

.exam-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--border);
}

.exam-item:first-child {
  padding-top: 0;
}

.exam-item:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.exam-item strong {
  color: var(--heading);
  font-size: 12px;
  font-weight: 650;
}

.option-count {
  background: #20304a;
  color: #93c5fd;
  font-size: 11px;
  font-weight: 650;
  padding: 5px 9px;
  border-radius: 6px;
  white-space: nowrap;
}

/* =========================
   RESPONSIVE DESIGN
========================== */

@media (max-width: 1100px) {
  .workflow-step {
    padding: 14px 12px;
    gap: 9px;
  }

  .step-sub {
    font-size: 10px;
  }
}

@media (max-width: 960px) {
  .workflow {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .workflow-step:nth-child(2) {
    border-right: 0;
  }

  .workflow-step:nth-child(-n+2) {
    border-bottom: 1px solid var(--border);
  }
}

@media (max-width: 600px) {
  .page-title {
    font-size: 25px;
  }

  .head-actions {
    width: 100%;
  }

  .head-actions .v-btn {
    flex-grow: 1;
    font-size: 11px;
  }

  .stat-card {
    padding: 12px;
  }

  .stat-value {
    font-size: 25px;
  }

  .stat-description {
    font-size: 10px;
  }

  .workflow-step {
    padding: 12px;
  }

  .step-title {
    font-size: 11px;
  }

  .step-sub {
    display: none;
  }

  .card-head {
    padding: 16px;
    flex-wrap: wrap;
  }

  .panel-card .v-card__text {
    padding: 16px;
  }

  .upload-zone {
    min-height: 220px;
    padding: 25px 15px;
  }

  .upload-title {
    font-size: 14px;
  }

  .detail-grid {
    grid-template-columns: 1fr;
  }

  .paper-title {
    font-size: 15px;
  }

  .preview-footer .primary-btn {
    width: 100%;
  }

  .upload-actions .primary-btn {
    flex-grow: 1;
  }
}
</style>
