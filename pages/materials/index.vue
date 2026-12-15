<template>
  <div>
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <h1 class="page-title">
          Materials
        </h1>
        <p class="page-subtitle">
          Upload lesson notes and past papers. Each file is processed automatically, then questions are generated from it for you to review.
        </p>
      </div>

      <v-btn class="create-btn" large @click="openUploadDialog">
        <v-icon left size="18">
          mdi-upload
        </v-icon>
        Upload material
      </v-btn>
    </div>

    <!-- ============ SUMMARY ============ -->
    <v-row dense class="mb-4">
      <v-col v-for="stat in stats" :key="stat.label" cols="6" md="3">
        <div class="stat-card">
          <span class="stat-icon" :class="stat.cls">
            <v-icon size="20">{{ stat.icon }}</v-icon>
          </span>
          <div>
            <div class="stat-value">
              {{ stat.value }}
            </div>
            <div class="stat-label">
              {{ stat.label }}
            </div>
          </div>
        </div>
      </v-col>
    </v-row>

    <!-- Live processing banner -->
    <v-alert
      v-if="processingCount"
      dense
      text
      type="info"
      border="left"
      class="mb-4 processing-alert"
    >
      {{ processingCount }}
      {{ processingCount === 1 ? 'material is' : 'materials are' }}
      being processed. This list refreshes automatically.
    </v-alert>

    <v-card class="panel-card" flat>
      <!-- ============ TOOLBAR ============ -->
      <div class="toolbar">
        <div class="toolbar-title">
          All materials
        </div>

        <div class="toolbar-right">
          <v-select
            v-model="typeFilter"
            :items="typeFilterOptions"
            prepend-inner-icon="mdi-file-document-outline"
            outlined
            dense
            hide-details
            class="dark-field filter-field"
          />

          <v-select
            v-model="statusFilter"
            :items="statusFilterOptions"
            prepend-inner-icon="mdi-progress-check"
            outlined
            dense
            hide-details
            class="dark-field filter-field"
          />

          <v-text-field
            v-model="search"
            placeholder="Search materials"
            prepend-inner-icon="mdi-magnify"
            outlined
            dense
            hide-details
            clearable
            class="dark-field search-field"
          />

          <v-tooltip top>
            <template #activator="{ on, attrs }">
              <v-btn
                icon
                class="refresh-btn"
                :loading="loading"
                aria-label="Refresh list"
                v-bind="attrs"
                v-on="on"
                @click="loadMaterials"
              >
                <v-icon>mdi-refresh</v-icon>
              </v-btn>
            </template>
            <span>Refresh</span>
          </v-tooltip>
        </div>
      </div>

      <!-- ============ TABLE ============ -->
      <v-data-table
        :headers="headers"
        :items="filteredMaterials"
        :search="search"
        :loading="loading"
        :footer-props="{ itemsPerPageText: 'Materials per page' }"
        loading-text="Loading materials…"
        class="dark-table"
      >
        <template #item.title="{ item }">
          <div class="title-cell">
            <span class="file-tile" :class="item.material_type === 'past_paper' ? 'is-paper' : 'is-lesson'">
              <v-icon size="20">
                {{ item.material_type === 'past_paper' ? 'mdi-file-document-edit-outline' : 'mdi-book-open-page-variant-outline' }}
              </v-icon>
            </span>
            <div>
              <div class="cell-name">
                {{ item.title }}
              </div>
              <div class="cell-sub">
                ID {{ item.id }}
              </div>
            </div>
          </div>
        </template>

        <template #item.material_type="{ item }">
          <span class="type-chip" :class="getTypeClass(item.material_type)">
            {{ getTypeLabel(item.material_type) }}
          </span>
        </template>

        <template #item.medium="{ item }">
          <span class="medium-chip">
            {{ getMediumLabel(item.medium) }}
          </span>
        </template>

        <template #item.questions_count="{ item }">
          <span class="q-chip" :class="{ zero: !item.questions_count }">
            {{ item.questions_count || 0 }}
          </span>
        </template>

        <template #item.processing_status="{ item }">
          <span class="status-pill" :class="getStatusClass(item.processing_status)">
            <v-icon size="14" :class="{ spin: isBusy(item.processing_status) }">
              {{ getStatusIcon(item.processing_status) }}
            </v-icon>
            {{ getStatusLabel(item.processing_status) }}
          </span>
        </template>

        <template #item.created_at="{ item }">
          <span class="date-text">{{ formatDate(item.created_at) }}</span>
        </template>

        <template #item.actions="{ item }">
          <div class="actions-cell">
            <v-btn
              small
              depressed
              class="questions-btn"
              @click="viewQuestions(item)"
            >
              <v-icon left x-small>
                mdi-help-circle-outline
              </v-icon>
              Questions
            </v-btn>

            <v-tooltip top>
              <template #activator="{ on, attrs }">
                <span v-bind="attrs" v-on="on">
                  <v-btn
                    icon
                    small
                    class="icon-btn view"
                    aria-label="View details"
                    :disabled="item.processing_status !== 'completed'"
                    @click="viewMaterial(item)"
                  >
                    <v-icon size="18">
                      mdi-eye-outline
                    </v-icon>
                  </v-btn>
                </span>
              </template>
              <span>{{ item.processing_status === 'completed' ? 'View details' : 'Available once processing is complete' }}</span>
            </v-tooltip>

            <v-tooltip top>
              <template #activator="{ on, attrs }">
                <span v-bind="attrs" v-on="on">
                  <v-btn
                    icon
                    small
                    class="icon-btn edit"
                    aria-label="Edit material"
                    :disabled="item.processing_status !== 'completed'"
                    @click="editMaterial(item)"
                  >
                    <v-icon size="18">
                      mdi-pencil-outline
                    </v-icon>
                  </v-btn>
                </span>
              </template>
              <span>{{ item.processing_status === 'completed' ? 'Edit' : 'Available once processing is complete' }}</span>
            </v-tooltip>

            <v-tooltip top>
              <template #activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="icon-btn delete"
                  aria-label="Delete material"
                  v-bind="attrs"
                  v-on="on"
                  @click="confirmDelete(item)"
                >
                  <v-icon size="18">
                    mdi-trash-can-outline
                  </v-icon>
                </v-btn>
              </template>
              <span>Delete</span>
            </v-tooltip>
          </div>
        </template>

        <template #no-data>
          <div class="empty-state">
            <v-icon size="44" color="var(--ql-faint)">
              mdi-file-upload-outline
            </v-icon>
            <div class="empty-title">
              {{ typeFilter !== 'all' || statusFilter !== 'all' ? 'No materials match these filters' : 'No materials yet' }}
            </div>
            <div class="empty-text">
              {{ typeFilter !== 'all' || statusFilter !== 'all' ? 'Try changing the type or status filter.' : 'Upload a PDF, Word or text file to start generating questions.' }}
            </div>
            <v-btn
              v-if="typeFilter !== 'all' || statusFilter !== 'all'"
              small
              text
              class="cancel-btn mt-2"
              @click="clearFilters"
            >
              Clear filters
            </v-btn>
            <v-btn v-else class="create-btn mt-4" @click="openUploadDialog">
              <v-icon left size="18">
                mdi-upload
              </v-icon>
              Upload material
            </v-btn>
          </div>
        </template>

        <template #no-results>
          <div class="empty-state">
            <v-icon size="40" color="var(--ql-faint)">
              mdi-magnify-close
            </v-icon>
            <div class="empty-title">
              No matching materials
            </div>
            <div class="empty-text">
              Try a different search term.
            </div>
            <v-btn small text class="cancel-btn mt-2" @click="search = ''">
              Clear search
            </v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- ============ VIEW DIALOG ============ -->
    <v-dialog v-model="viewDialog" max-width="720" scrollable>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <div>
            Material details
            <div v-if="selectedMaterial" class="dialog-sub">
              {{ selectedMaterial.title }}
            </div>
          </div>
          <v-spacer />
          <v-btn icon small aria-label="Close" @click="viewDialog = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text v-if="selectedMaterial" class="dialog-body">
          <div class="detail-grid">
            <div class="detail-item">
              <div class="detail-key">
                Type
              </div>
              <span class="type-chip" :class="getTypeClass(selectedMaterial.material_type)">
                {{ getTypeLabel(selectedMaterial.material_type) }}
              </span>
            </div>

            <div class="detail-item">
              <div class="detail-key">
                Medium
              </div>
              <span class="medium-chip">{{ getMediumLabel(selectedMaterial.medium) }}</span>
            </div>

            <div class="detail-item">
              <div class="detail-key">
                Status
              </div>
              <span class="status-pill" :class="getStatusClass(selectedMaterial.processing_status)">
                <v-icon size="14">
                  {{ getStatusIcon(selectedMaterial.processing_status) }}
                </v-icon>
                {{ getStatusLabel(selectedMaterial.processing_status) }}
              </span>
            </div>

            <div class="detail-item">
              <div class="detail-key">
                Grade
              </div>
              <div class="detail-value">
                {{ selectedMaterial.grade_name || 'N/A' }}
              </div>
            </div>

            <div class="detail-item">
              <div class="detail-key">
                Subject
              </div>
              <div class="detail-value">
                {{ selectedMaterial.subject_name || 'N/A' }}
              </div>
            </div>

            <div class="detail-item">
              <div class="detail-key">
                Questions generated
              </div>
              <div class="detail-value">
                {{ selectedMaterial.questions_count || 0 }}
              </div>
            </div>
          </div>

          <div class="detail-key mt-5 mb-2">
            Extracted text preview
          </div>
          <div class="text-preview-container">
            <div class="text-preview">
              {{ selectedMaterial.extracted_text_preview || 'No text extracted yet.' }}
            </div>
          </div>

          <div
            v-if="selectedMaterial.chunks && selectedMaterial.chunks.length > 0"
            class="muted mt-3"
          >
            The text was split into {{ selectedMaterial.chunks.length }} chunks for question generation.
          </div>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn
            v-if="selectedMaterial"
            text
            class="link-btn"
            @click="goToQuestions"
          >
            Open questions
          </v-btn>
          <v-btn text class="cancel-btn" @click="viewDialog = false">
            Close
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ EDIT DIALOG ============ -->
    <v-dialog v-model="editDialog" max-width="640" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <div>
            Edit material
            <div class="dialog-sub">
              Change the title, grade, subject or medium.
            </div>
          </div>
          <v-spacer />
          <v-btn icon small aria-label="Close" :disabled="saving" @click="editDialog = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="dialog-body">
          <v-text-field
            v-model="editForm.title"
            label="Title"
            outlined
            dense
            class="dark-field mt-3"
          />

          <v-select
            v-model="editForm.grade_id"
            :items="grades"
            item-text="name"
            item-value="id"
            label="Grade"
            outlined
            dense
            class="dark-field"
          />

          <v-select
            v-model="editForm.subject_id"
            :items="subjects"
            item-text="name"
            item-value="id"
            label="Subject"
            :placeholder="editForm.grade_id ? 'Select a subject' : 'Choose a grade first'"
            :loading="subjectsLoading"
            :disabled="!editForm.grade_id || subjectsLoading"
            no-data-text="No subjects available for this grade"
            outlined
            dense
            class="dark-field"
          />

          <v-select
            v-model="editForm.medium"
            :items="mediums"
            item-text="label"
            item-value="value"
            label="Medium"
            outlined
            dense
            class="dark-field"
          />
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="saving" @click="editDialog = false">
            Cancel
          </v-btn>
          <v-btn class="save-btn" :loading="saving" :disabled="saving" @click="updateMaterial">
            Save changes
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ DELETE DIALOG ============ -->
    <v-dialog v-model="deleteDialog" max-width="460" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          Delete this material?
        </v-card-title>

        <v-card-text class="delete-text">
          <strong>{{ materialToDelete ? materialToDelete.title : '' }}</strong>
          will be removed. This can’t be undone.
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="deleting" @click="deleteDialog = false">
            Keep material
          </v-btn>
          <v-btn class="danger-btn" :loading="deleting" :disabled="deleting" @click="deleteMaterial">
            Delete material
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ UPLOAD DIALOG ============ -->
    <v-dialog v-model="uploadDialog" max-width="720" persistent scrollable>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <div>
            Upload material
            <div class="dialog-sub">
              After upload the file is processed in the background. You can leave this page.
            </div>
          </div>
          <v-spacer />
          <v-btn icon small aria-label="Close" :disabled="uploading" @click="closeUploadDialog">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="dialog-body">
          <!-- 1. About -->
          <section class="form-section">
            <h3 class="section-title">
              About the material
            </h3>

            <v-text-field
              v-model="uploadForm.title"
              label="Material title"
              placeholder="e.g. Grade 10 Science – Chapter 3"
              outlined
              dense
              class="dark-field mt-3"
            />

            <v-row dense>
              <v-col cols="12" sm="6">
                <v-select
                  v-model="uploadForm.material_type"
                  :items="materialTypes"
                  item-text="label"
                  item-value="value"
                  label="Material type"
                  outlined
                  dense
                  class="dark-field"
                />
              </v-col>
              <v-col cols="12" sm="6">
                <v-select
                  v-model="uploadForm.medium"
                  :items="mediums"
                  item-text="label"
                  item-value="value"
                  label="Medium"
                  outlined
                  dense
                  class="dark-field"
                />
              </v-col>
            </v-row>
          </section>

          <!-- 2. Placement -->
          <section class="form-section">
            <h3 class="section-title">
              Where it belongs
            </h3>
            <p class="section-hint">
              {{ isGovernmentUpload ? 'Government exams need the exam and its subject.' : 'Choose the grade, then the subject.' }}
            </p>

            <v-select
              v-model="uploadForm.grade_id"
              :items="grades"
              item-text="name"
              item-value="id"
              label="Grade"
              outlined
              dense
              class="dark-field"
            />

            <!-- Government exam -->
            <v-select
              v-if="isGovernmentUpload"
              v-model="uploadForm.government_exam_id"
              :items="governmentExams"
              item-text="name"
              item-value="id"
              label="Government exam"
              :loading="governmentExamsLoading"
              :disabled="!uploadForm.grade_id || governmentExamsLoading"
              no-data-text="No government exams available"
              outlined
              dense
              class="dark-field"
            />

            <v-select
              v-if="isGovernmentUpload"
              v-model="uploadForm.government_exam_subject_id"
              :items="governmentExamSubjects"
              item-text="name"
              item-value="id"
              label="Exam subject"
              :placeholder="uploadForm.government_exam_id ? 'Select a subject' : 'Choose an exam first'"
              :loading="governmentSubjectsLoading"
              :disabled="!uploadForm.government_exam_id || governmentSubjectsLoading"
              no-data-text="No subjects available for this exam"
              outlined
              dense
              class="dark-field"
            />

            <!-- School subject -->
            <v-select
              v-if="!isGovernmentUpload"
              v-model="uploadForm.subject_id"
              :items="subjects"
              item-text="name"
              item-value="id"
              label="Subject"
              :placeholder="uploadForm.grade_id ? 'Select a subject' : 'Choose a grade first'"
              :loading="subjectsLoading"
              :disabled="!uploadForm.grade_id || subjectsLoading"
              no-data-text="No subjects available for this grade"
              outlined
              dense
              class="dark-field"
            />
          </section>

          <!-- 3. File -->
          <section class="form-section">
            <h3 class="section-title">
              File
            </h3>
            <p class="section-hint">
              PDF, Word (.docx) or plain text (.txt).
            </p>

            <v-file-input
              v-model="uploadForm.file"
              label="Choose a file"
              accept=".pdf,.docx,.txt"
              outlined
              dense
              show-size
              prepend-icon=""
              prepend-inner-icon="mdi-file-upload-outline"
              class="dark-field"
            />
          </section>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="uploading" @click="closeUploadDialog">
            Cancel
          </v-btn>
          <v-btn class="save-btn" :loading="uploading" :disabled="uploading" @click="uploadMaterial">
            Upload
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Fallback notifications when $toast is not installed -->
    <v-snackbar v-model="snackbar" :color="snackbarColor" timeout="3500" top right>
      {{ snackbarMessage }}
      <template #action="{ attrs }">
        <v-btn text v-bind="attrs" @click="snackbar = false">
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
      loading: false,
      saving: false,
      uploading: false,
      deleting: false,
      subjectsLoading: false,
      search: '',

      typeFilter: 'all',
      statusFilter: 'all',

      typeFilterOptions: [
        { text: 'All types', value: 'all' },
        { text: 'Lesson material', value: 'lesson' },
        { text: 'Past paper', value: 'past_paper' }
      ],

      statusFilterOptions: [
        { text: 'All statuses', value: 'all' },
        { text: 'Processing', value: 'processing' },
        { text: 'Ready', value: 'ready' },
        { text: 'Failed', value: 'failed' }
      ],

      snackbar: false,
      snackbarMessage: '',
      snackbarColor: 'success',

      materials: [],
      grades: [],
      subjects: [],

      governmentExams: [],
      governmentExamSubjects: [],

      governmentExamsLoading: false,
      governmentSubjectsLoading: false,

      selectedMaterial: null,
      viewDialog: false,
      uploadDialog: false,
      editDialog: false,
      deleteDialog: false,
      materialToDelete: null,

      mediums: [
        { label: 'Sinhala medium', value: 'si' },
        { label: 'English medium', value: 'en' },
        { label: 'Tamil medium', value: 'ta' }
      ],

      materialTypes: [
        { label: 'Lesson material', value: 'lesson' },
        { label: 'Past paper', value: 'past_paper' }
      ],

      editForm: {
        id: null,
        title: '',
        grade_id: null,
        subject_id: null,
        medium: null
      },

      uploadForm: {
        title: '',
        grade_id: null,
        subject_id: null,

        government_exam_id: null,
        government_exam_subject_id: null,

        medium: 'si',
        material_type: 'lesson',
        file: null
      },

      headers: [
        { text: 'Material', value: 'title', sortable: true },
        { text: 'Type', value: 'material_type', sortable: true },
        { text: 'Medium', value: 'medium', sortable: true },
        { text: 'Questions', value: 'questions_count', sortable: true },
        { text: 'Status', value: 'processing_status', sortable: true },
        { text: 'Created', value: 'created_at', sortable: true },
        { text: 'Actions', value: 'actions', sortable: false, align: 'end' }
      ]
    }
  },

  computed: {
    isGovernmentUpload () {
      const selectedGrade = this.grades.find(
        grade => Number(grade.id) === Number(this.uploadForm.grade_id)
      )

      if (!selectedGrade) {
        return false
      }

      const category = String(selectedGrade.category || '').toLowerCase()
      const slug = String(selectedGrade.slug || '').toLowerCase()

      return (
        slug === 'gov' ||
        category === 'government exam' ||
        category === 'gov'
      )
    },

    processingCount () {
      return this.materials.filter(m => this.isBusy(m.processing_status)).length
    },

    stats () {
      const total = this.materials.length
      const ready = this.materials.filter(m => m.processing_status === 'completed').length
      const failed = this.materials.filter(m => m.processing_status === 'failed').length

      return [
        { label: 'Total materials', value: total, icon: 'mdi-folder-multiple-outline', cls: 'blue' },
        { label: 'Processing', value: this.processingCount, icon: 'mdi-progress-clock', cls: 'amber' },
        { label: 'Ready', value: ready, icon: 'mdi-check-circle-outline', cls: 'green' },
        { label: 'Failed', value: failed, icon: 'mdi-alert-circle-outline', cls: 'red' }
      ]
    },

    filteredMaterials () {
      return this.materials.filter((m) => {
        if (this.typeFilter !== 'all' && m.material_type !== this.typeFilter) {
          return false
        }

        if (this.statusFilter === 'processing' && !this.isBusy(m.processing_status)) {
          return false
        }
        if (this.statusFilter === 'ready' && m.processing_status !== 'completed') {
          return false
        }
        if (this.statusFilter === 'failed' && m.processing_status !== 'failed') {
          return false
        }

        return true
      })
    }
  },

  watch: {
    // Upload dialog — grade change resets subject and reloads list.
    // Also handles Government Exam flow.
    'uploadForm.grade_id' (newValue, oldValue) {
      if (newValue === oldValue) {
        return
      }

      this.uploadForm.subject_id = null
      this.uploadForm.government_exam_id = null
      this.uploadForm.government_exam_subject_id = null

      this.subjects = []
      this.governmentExams = []
      this.governmentExamSubjects = []

      if (!newValue) {
        return
      }

      if (this.isGovernmentUpload) {
        this.loadGovernmentExams()
      } else {
        this.loadSubjects(newValue)
      }
    },

    // Upload dialog — government exam change reloads its subjects.
    'uploadForm.government_exam_id' (newValue, oldValue) {
      if (newValue === oldValue) {
        return
      }

      this.uploadForm.government_exam_subject_id = null
      this.governmentExamSubjects = []

      if (newValue) {
        this.loadGovernmentExamSubjects(newValue)
      }
    },

    // Edit dialog — grade change resets subject and reloads list.
    // When editing we set grade_id deliberately via editMaterial(),
    // so this only triggers once for the user action, not on open.
    'editForm.grade_id' (newValue, oldValue) {
      if (newValue === oldValue) {
        return
      }

      this.editForm.subject_id = null
      this.subjects = []

      if (newValue) {
        this.loadSubjects(newValue)
      }
    }
  },

  async mounted () {
    this.loadMaterials()
    await this.loadGrades()

    // Auto-refresh every 5 seconds only if there are pending materials.
    this.interval = setInterval(() => {
      const hasPending = this.materials.some(
        m =>
          m.processing_status === 'pending' ||
          m.processing_status === 'processing'
      )

      if (hasPending) {
        this.loadMaterials()
      }
    }, 5000)
  },

  beforeDestroy () {
    if (this.interval) {
      clearInterval(this.interval)
    }
  },

  methods: {
    /**
     * Uses $toast when it is installed, otherwise a snackbar.
     */
    notify (type, message) {
      if (this.$toast && typeof this.$toast[type] === 'function') {
        this.$toast[type](message)
        return
      }

      this.snackbarMessage = message
      this.snackbarColor = type === 'error' ? 'error' : 'success'
      this.snackbar = true
    },

    clearFilters () {
      this.typeFilter = 'all'
      this.statusFilter = 'all'
    },

    isBusy (status) {
      return ['pending', 'processing', 'generating_questions'].includes(status)
    },

    async loadMaterials () {
      try {
        this.loading = true

        const response = await this.$axios.get('/admin/materials')

        this.materials = response.data.data || []
      } catch (error) {
        console.error('Failed to load materials:', error)
      } finally {
        this.loading = false
      }
    },

    async loadGrades () {
      try {
        const response = await this.$axios.get('/admin/grades')
        this.grades = response.data.data || response.data
      } catch (error) {
        console.error('Failed to load grades', error)
        this.notify('error', 'Failed to load grades')
      }
    },

    // Loads subjects for a given grade only. GOV grades use the
    // `grade_category=gov` filter instead of the grade relationship.
    async loadSubjects (gradeId) {
      if (!gradeId) {
        this.subjects = []
        return
      }

      try {
        this.subjectsLoading = true

        const selectedGrade = this.grades.find(
          grade => Number(grade.id) === Number(gradeId)
        )

        if (!selectedGrade) {
          this.subjects = []
          return
        }

        const category = String(
          selectedGrade.category || ''
        ).toLowerCase()

        const slug = String(selectedGrade.slug || '').toLowerCase()

        // Government exams use a separate subject API.
        if (
          slug === 'gov' ||
          category === 'government exam' ||
          category === 'gov'
        ) {
          this.subjects = []
          return
        }

        const response = await this.$axios.get('/public/subjects', {
          params: { grade_id: gradeId }
        })

        const data = response.data

        if (data && data.success) {
          this.subjects = data.data || []
        } else {
          this.subjects = []

          const message = (data && data.message) || 'Unable to load subjects.'

          this.notify('error', message)
        }
      } catch (error) {
        console.error('Failed to load subjects:', error)

        this.subjects = []

        const message =
          error.response?.data?.message || 'Failed to load subjects'

        this.notify('error', message)
      } finally {
        this.subjectsLoading = false
      }
    },

    // Loads the list of government exams (Exam Type dropdown).
    async loadGovernmentExams () {
      try {
        this.governmentExamsLoading = true

        const response = await this.$axios.get('/admin/government-exams', {
          params: {
            is_active: 1,
            per_page: 100
          }
        })

        this.governmentExams = response.data?.data?.data || []
      } catch (error) {
        console.error('Failed to load government exams:', error)

        this.governmentExams = []

        const message =
          error.response?.data?.message || 'Failed to load government exams'

        this.notify('error', message)
      } finally {
        this.governmentExamsLoading = false
      }
    },

    // Loads the subjects belonging to a specific government exam.
    async loadGovernmentExamSubjects (examId) {
      if (!examId) {
        this.governmentExamSubjects = []
        return
      }

      try {
        this.governmentSubjectsLoading = true

        const response = await this.$axios.get(
          '/admin/government-exam-subjects',
          {
            params: {
              government_exam_id: examId,
              is_active: 1,
              per_page: 100
            }
          }
        )

        this.governmentExamSubjects = response.data?.data?.data || []
      } catch (error) {
        console.error('Failed to load government exam subjects:', error)

        this.governmentExamSubjects = []

        const message =
          error.response?.data?.message || 'Failed to load exam subjects'

        this.notify('error', message)
      } finally {
        this.governmentSubjectsLoading = false
      }
    },

    async viewMaterial (material) {
      try {
        const response = await this.$axios.get(`/admin/materials/${material.id}`)
        const materialData = response.data.data || response.data

        this.selectedMaterial = {
          ...materialData,
          grade_name: materialData.grade?.name || materialData.grade_name || materialData.grade,
          subject_name: materialData.subject?.name || materialData.subject_name || materialData.subject,
          title: materialData.title,
          material_type: materialData.material_type,
          medium: materialData.medium,
          processing_status: materialData.processing_status,
          extracted_text_preview: materialData.extracted_text_preview,
          questions_count: materialData.questions_count || 0,
          chunks: materialData.chunks || []
        }
        this.viewDialog = true
      } catch (error) {
        console.error('Failed to load material', error)
        this.notify('error', 'Failed to load material')
      }
    },

    goToQuestions () {
      if (this.selectedMaterial) {
        this.viewDialog = false
        this.viewQuestions(this.selectedMaterial)
      }
    },

    openUploadDialog () {
      this.subjects = []
      this.governmentExams = []
      this.governmentExamSubjects = []

      this.uploadForm = {
        title: '',
        grade_id: null,
        subject_id: null,

        government_exam_id: null,
        government_exam_subject_id: null,

        medium: 'si',
        material_type: 'lesson',
        file: null
      }

      this.uploadDialog = true
    },

    closeUploadDialog () {
      this.uploadDialog = false
      this.subjects = []
      this.governmentExams = []
      this.governmentExamSubjects = []

      this.uploadForm = {
        title: '',
        grade_id: null,
        subject_id: null,

        government_exam_id: null,
        government_exam_subject_id: null,

        medium: 'si',
        material_type: 'lesson',
        file: null
      }
    },

    // Opens the edit dialog and restores the saved subject id after
    // subjects for the material's grade are loaded.
    async editMaterial (material) {
      this.subjects = []

      this.editForm = {
        id: material.id,
        title: material.title,
        grade_id: null,
        subject_id: null,
        medium: material.medium
      }

      this.editDialog = true

      // Ensure watcher does not fire from the null reset above.
      await this.$nextTick()

      // Setting grade_id triggers the watcher which loads subjects.
      this.editForm.grade_id = material.grade_id

      // Let the watcher start loading before we wait for it.
      await this.$nextTick()

      // Wait until loadSubjects finishes before restoring subject_id.
      await this.waitForSubjects()

      this.editForm.subject_id = material.subject_id
    },

    // Small helper so editMaterial() can wait for the watcher's
    // loadSubjects() call to complete without a duplicate request.
    async waitForSubjects () {
      const maxWait = 5000
      const step = 50
      let waited = 0

      while (this.subjectsLoading && waited < maxWait) {
        // eslint-disable-next-line no-await-in-loop
        await new Promise(resolve => setTimeout(resolve, step))
        waited += step
      }
    },

    async updateMaterial () {
      if (!this.editForm.title || !this.editForm.title.trim()) {
        this.notify('error', 'Title is required')
        return
      }

      if (!this.editForm.grade_id) {
        this.notify('error', 'Grade is required')
        return
      }

      if (!this.editForm.subject_id) {
        this.notify('error', 'Subject is required')
        return
      }

      if (!this.editForm.medium) {
        this.notify('error', 'Medium is required')
        return
      }

      this.saving = true

      try {
        await this.$axios.put(`/admin/materials/${this.editForm.id}`, {
          title: this.editForm.title,
          grade_id: this.editForm.grade_id,
          subject_id: this.editForm.subject_id,
          medium: this.editForm.medium
        })

        this.notify('success', 'Material updated successfully')
        this.editDialog = false
        await this.loadMaterials()
      } catch (error) {
        console.error('Failed to update material', error)
        const message = error.response?.data?.message || 'Failed to update material'
        this.notify('error', message)
      } finally {
        this.saving = false
      }
    },

    confirmDelete (material) {
      this.materialToDelete = material
      this.deleteDialog = true
    },

    async deleteMaterial () {
      if (!this.materialToDelete) {
        return
      }

      this.deleting = true

      try {
        await this.$axios.delete(`/admin/materials/${this.materialToDelete.id}`)
        this.notify('success', 'Material deleted successfully')
        this.deleteDialog = false
        this.materialToDelete = null
        await this.loadMaterials()
      } catch (error) {
        console.error('Failed to delete material', error)
        const message = error.response?.data?.message || 'Failed to delete material'
        this.notify('error', message)
      } finally {
        this.deleting = false
      }
    },

    viewQuestions (material) {
      this.$router.push(`/materials/${material.id}/questions`)
    },

    async uploadMaterial () {
      if (!this.uploadForm.title || !this.uploadForm.title.trim()) {
        this.notify('error', 'Title is required')
        return
      }

      if (!this.uploadForm.grade_id) {
        this.notify('error', 'Grade is required')
        return
      }

      // Government vs School validation
      if (this.isGovernmentUpload) {
        if (!this.uploadForm.government_exam_id) {
          this.notify('error', 'Government exam is required')
          return
        }

        if (!this.uploadForm.government_exam_subject_id) {
          this.notify('error', 'Government exam subject is required')
          return
        }
      } else if (!this.uploadForm.subject_id) {
        this.notify('error', 'Subject is required')
        return
      }

      if (!this.uploadForm.medium) {
        this.notify('error', 'Medium is required')
        return
      }

      if (!this.uploadForm.material_type) {
        this.notify('error', 'Material type is required')
        return
      }

      if (!this.uploadForm.file) {
        this.notify('error', 'Please select a file')
        return
      }

      this.uploading = true

      try {
        const formData = new FormData()

        // Government Exam: only send government_exam_subject_id
        // School: send grade_id + subject_id
        if (this.isGovernmentUpload) {
          formData.append(
            'government_exam_subject_id',
            this.uploadForm.government_exam_subject_id
          )
        } else {
          formData.append('grade_id', this.uploadForm.grade_id)
          formData.append('subject_id', this.uploadForm.subject_id)
        }

        formData.append('medium', this.uploadForm.medium)
        formData.append('title', this.uploadForm.title)
        formData.append('material_type', this.uploadForm.material_type)

        const file = Array.isArray(this.uploadForm.file)
          ? this.uploadForm.file[0]
          : this.uploadForm.file

        formData.append('file', file)

        const response = await this.$axios.post('/admin/materials/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        })

        this.notify('success', response.data.message || 'Material uploaded successfully')
        this.closeUploadDialog()
        await this.loadMaterials()
      } catch (error) {
        console.error('Upload failed', error)
        const message = error.response?.data?.message || 'Upload failed'
        this.notify('error', message)
      } finally {
        this.uploading = false
      }
    },

    formatDate (value) {
      if (!value) {
        return '—'
      }

      const date = new Date(value)

      if (isNaN(date.getTime())) {
        return String(value)
      }

      return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    },

    getMediumLabel (medium) {
      const labels = {
        si: 'Sinhala',
        en: 'English',
        ta: 'Tamil'
      }
      return labels[medium] || medium || 'N/A'
    },

    getStatusClass (status) {
      const classes = {
        completed: 'st-green',
        pending: 'st-amber',
        processing: 'st-cyan',
        generating_questions: 'st-cyan',
        failed: 'st-red'
      }
      return classes[status] || 'st-neutral'
    },

    getStatusIcon (status) {
      const icons = {
        completed: 'mdi-check-circle-outline',
        pending: 'mdi-clock-outline',
        processing: 'mdi-loading',
        generating_questions: 'mdi-loading',
        failed: 'mdi-alert-circle-outline'
      }
      return icons[status] || 'mdi-help-circle-outline'
    },

    getStatusLabel (status) {
      const labels = {
        completed: 'Completed',
        pending: 'Pending',
        processing: 'Processing',
        generating_questions: 'Generating questions',
        failed: 'Failed'
      }
      return labels[status] || status
    },

    getTypeLabel (type) {
      const normalized = String(type || '').trim().toLowerCase()

      if (normalized === 'lesson') {
        return 'Lesson'
      }

      if (normalized === 'past_paper') {
        return 'Past paper'
      }

      return 'Unknown'
    },

    getTypeClass (type) {
      const normalized = String(type || '').trim().toLowerCase()

      return normalized === 'lesson' ? 'ty-lesson' : 'ty-paper'
    }
  }
}
</script>

<style scoped>
/* ---------- Header ---------- */
.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.page-title {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 26px;
  margin: 0;
}
.page-subtitle {
  color: var(--ql-muted);
  font-size: 14px;
  line-height: 1.5;
  max-width: 620px;
  margin: 6px 0 0;
}
.muted { color: var(--ql-faint); font-size: 13px; }

/* ---------- Buttons ---------- */
.create-btn {
  background: linear-gradient(90deg, var(--ql-grad-a), var(--ql-grad-b)) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  box-shadow: none !important;
}
.save-btn {
  background: linear-gradient(90deg, var(--ql-grad-a), var(--ql-grad-b)) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.cancel-btn { color: var(--ql-muted) !important; text-transform: none; letter-spacing: 0; }
.link-btn { color: var(--ql-accent) !important; text-transform: none; letter-spacing: 0; font-weight: 600; }
.refresh-btn { color: var(--ql-accent) !important; }
.danger-btn {
  background: var(--ql-red) !important;
  color: #fff !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.questions-btn {
  background: var(--ql-violet-soft) !important;
  color: var(--ql-violet-text) !important;
  font-weight: 600;
  letter-spacing: 0;
  text-transform: none;
}
.icon-btn.view   { color: var(--ql-accent) !important; }
.icon-btn.edit   { color: var(--ql-amber-text) !important; }
.icon-btn.delete { color: var(--ql-red) !important; }
.icon-btn:hover  { background: var(--ql-hover); }
.icon-btn.v-btn--disabled { opacity: 0.35; }
.icon-btn:focus-visible,
.questions-btn:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }

/* ---------- Stats ---------- */
.stat-card {
  box-shadow: var(--ql-shadow);
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  background: var(--ql-surface);
  border: 1px solid var(--ql-border);
  border-radius: 12px;
}
.stat-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
}
.stat-icon.blue  { background: var(--ql-blue-soft); color: var(--ql-blue-text); }
.stat-icon.green { background: var(--ql-green-soft); color: var(--ql-green-text); }
.stat-icon.amber { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.stat-icon.red   { background: var(--ql-red-soft); color: var(--ql-red); }
.stat-icon .v-icon { color: inherit !important; }
.stat-value {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.1;
}
.stat-label { color: var(--ql-muted); font-size: 12.5px; margin-top: 2px; }

.processing-alert { background: var(--ql-blue-soft) !important; }

/* ---------- Panel / toolbar ---------- */
.panel-card {
  box-shadow: var(--ql-shadow) !important;
  background: var(--ql-surface) !important;
  border: 1px solid var(--ql-border);
  border-radius: 14px;
  overflow: hidden;
}
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--ql-border);
}
.toolbar-title {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 600;
  font-size: 15px;
}
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1 1 620px;
  justify-content: flex-end;
  flex-wrap: wrap;
}
.filter-field { flex: 0 1 170px; min-width: 150px; }
.search-field { flex: 0 1 240px; min-width: 190px; }

/* ---------- Fields ---------- */
.dark-field ::v-deep .v-input__control .v-input__slot {
  background: var(--ql-field-bg) !important;
  border-radius: 8px;
}
.dark-field ::v-deep fieldset { border-color: var(--ql-border-strong) !important; }
.dark-field ::v-deep input,
.dark-field ::v-deep textarea,
.dark-field ::v-deep .v-select__selection,
.dark-field ::v-deep .v-file-input__text { color: var(--ql-text) !important; }
.dark-field ::v-deep .v-label { color: var(--ql-muted) !important; }
.dark-field.v-input--is-focused ::v-deep fieldset { border-color: var(--ql-accent) !important; }
.dark-field ::v-deep .v-icon { color: var(--ql-faint) !important; }

::v-deep .v-menu__content .v-list { background: var(--ql-surface-solid) !important; }
::v-deep .v-menu__content .v-list-item__title { color: var(--ql-text-2) !important; }
::v-deep .v-menu__content .v-list-item--active { background: var(--ql-accent-soft) !important; }
::v-deep .v-menu__content .v-list-item:hover { background: var(--ql-hover) !important; }

/* ---------- Table ---------- */
.dark-table { background: transparent !important; }
.dark-table ::v-deep table { background: transparent; }
.dark-table ::v-deep th {
  background: var(--ql-subtle) !important;
  color: var(--ql-muted) !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  height: 46px !important;
  border-bottom: 1px solid var(--ql-border) !important;
}
.dark-table ::v-deep th .v-icon { color: var(--ql-muted) !important; }
.dark-table ::v-deep td {
  color: var(--ql-text-2) !important;
  border-bottom: 1px solid var(--ql-row-line) !important;
  font-size: 14px;
  padding-top: 12px !important;
  padding-bottom: 12px !important;
}
.dark-table ::v-deep tbody tr:hover { background: var(--ql-field-bg) !important; }
.dark-table ::v-deep .v-data-footer {
  color: var(--ql-muted) !important;
  border-top: 1px solid var(--ql-border) !important;
}
.dark-table ::v-deep .v-data-footer .v-icon,
.dark-table ::v-deep .v-select__selection { color: var(--ql-muted) !important; }

.title-cell { display: flex; align-items: center; gap: 14px; min-width: 240px; }
.file-tile {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
}
.file-tile .v-icon { color: inherit !important; }
.file-tile.is-lesson { background: var(--ql-accent-soft); color: var(--ql-accent); }
.file-tile.is-paper  { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.cell-name { color: var(--ql-text); font-weight: 600; font-size: 14.5px; line-height: 1.35; }
.cell-sub { color: var(--ql-faint); font-size: 12px; margin-top: 2px; }
.date-text { color: var(--ql-text-2); font-size: 13.5px; white-space: nowrap; }

.type-chip,
.medium-chip {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
}
.ty-lesson { background: var(--ql-accent-soft); color: var(--ql-accent); }
.ty-paper  { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.medium-chip { background: var(--ql-violet-soft); color: var(--ql-violet-text); }

.q-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--ql-accent-soft);
  color: var(--ql-accent);
  font-weight: 700;
  font-size: 13px;
}
.q-chip.zero { background: var(--ql-neutral-soft); color: var(--ql-muted); }

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
}
.status-pill .v-icon { color: inherit !important; }
.st-green   { background: var(--ql-green-soft); color: var(--ql-green-text); }
.st-amber   { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.st-cyan    { background: var(--ql-accent-soft); color: var(--ql-accent); }
.st-red     { background: var(--ql-red-soft); color: var(--ql-red); }
.st-neutral { background: var(--ql-neutral-soft); color: var(--ql-text-2); }
.spin { animation: spin 1.2s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .spin { animation: none; } }

.actions-cell { display: inline-flex; align-items: center; gap: 4px; }

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 44px 16px;
  text-align: center;
}
.empty-title { color: var(--ql-text-2); font-weight: 600; font-size: 16px; margin-top: 10px; }
.empty-text { color: var(--ql-faint); font-size: 13.5px; margin-top: 4px; }

/* ---------- Dialogs ---------- */
.dialog-card {
  background: var(--ql-surface-solid) !important;
  border: 1px solid var(--ql-border);
  border-radius: 14px;
}
.dialog-title {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  padding: 20px 24px 8px !important;
}
.dialog-sub {
  color: var(--ql-muted);
  font-family: 'Roboto', sans-serif;
  font-weight: 400;
  font-size: 13.5px;
  margin-top: 4px;
}
.dialog-body { padding: 8px 24px !important; max-height: 68vh; color: var(--ql-text-2); }
.dialog-actions {
  border-top: 1px solid var(--ql-row-line);
  padding: 12px 24px !important;
}

.form-section {
  padding: 14px 0 6px;
  border-bottom: 1px solid var(--ql-row-line);
  margin-bottom: 8px;
}
.form-section:last-child { border-bottom: 0; }
.section-title { color: var(--ql-text); font-size: 15px; font-weight: 600; margin: 0; }
.section-hint { color: var(--ql-muted); font-size: 13px; margin: 2px 0 14px; }

.detail-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-top: 8px;
}
@media (max-width: 640px) { .detail-grid { grid-template-columns: 1fr 1fr; } }
.detail-key { color: var(--ql-muted); font-size: 12.5px; font-weight: 600; margin-bottom: 6px; }
.detail-value { color: var(--ql-text); font-size: 14.5px; }

.text-preview-container {
  background: var(--ql-field-bg);
  border: 1px solid var(--ql-border);
  border-radius: 10px;
  padding: 14px;
  max-height: 300px;
  overflow: auto;
}
.text-preview {
  font-family: 'Noto Sans Sinhala', 'Iskoola Pota', 'FM Abhaya', sans-serif;
  font-size: 14.5px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-wrap: break-word;
  color: var(--ql-text-2);
}

.delete-text { color: var(--ql-text-2) !important; font-size: 14.5px; }
.delete-text strong { color: var(--ql-text); }
</style>
