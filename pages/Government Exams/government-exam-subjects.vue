<template>
  <div>
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <h1 class="page-title">
          Government exam subjects
        </h1>
        <p class="page-subtitle">
          Add the subjects that make up each government exam. Questions are then added under these subjects.
        </p>
      </div>

      <v-btn class="create-btn" large @click="openCreateDialog">
        <v-icon left size="18">
          mdi-plus
        </v-icon>
        Add subject
      </v-btn>
    </div>

    <!-- ============ SUMMARY ============ -->
    <v-row dense class="mb-4">
      <v-col v-for="stat in stats" :key="stat.label" cols="12" sm="4">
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

    <v-card class="panel-card" flat>
      <!-- ============ TOOLBAR ============ -->
      <div class="toolbar">
        <div class="toolbar-title">
          Subjects
        </div>

        <div class="toolbar-right">
          <!-- Category filter -->
          <v-select
            v-model="filterCategoryId"
            :items="categories"
            item-text="name"
            item-value="id"
            placeholder="All categories"
            prepend-inner-icon="mdi-shape-outline"
            outlined
            dense
            clearable
            hide-details
            class="dark-field category-field"
          />

          <!-- Government exam filter -->
          <v-select
            v-model="filterExamId"
            :items="availableFilterExams"
            item-text="name"
            item-value="id"
            placeholder="All government exams"
            prepend-inner-icon="mdi-book-open-page-variant-outline"
            outlined
            dense
            clearable
            hide-details
            class="dark-field exam-field"
          />

          <!-- Search -->
          <v-text-field
            v-model="search"
            placeholder="Search subjects"
            prepend-inner-icon="mdi-magnify"
            outlined
            dense
            clearable
            hide-details
            class="dark-field search-field"
          />

          <!-- Refresh -->
          <v-btn
            outlined
            class="search-btn"
            :loading="loading"
            @click="refreshData"
          >
            <v-icon left size="18">
              mdi-refresh
            </v-icon>
            Refresh
          </v-btn>
        </div>
      </div>

      <!-- ============ TABLE ============ -->
      <v-data-table
        :headers="headers"
        :items="filteredSubjects"
        :page.sync="tablePage"
        :loading="loading"
        :items-per-page="15"
        item-key="id"
        :footer-props="{
          itemsPerPageOptions: [15, 30, 50],
          itemsPerPageText: 'Subjects per page'
        }"
        loading-text="Loading subjects…"
        class="dark-table"
      >
        <!-- Subject: image + name + languages -->
        <template #item.name="{ item }">
          <div class="subject-cell">
            <span class="subject-tile">
              <v-img
                v-if="item.icon"
                :src="item.icon"
                width="40"
                height="40"
                contain
                class="rounded"
              />
              <v-icon v-else size="22" color="var(--ql-accent)">
                mdi-book-open-page-variant
              </v-icon>
            </span>

            <div>
              <div class="cell-name">
                {{ item.name }}
              </div>

              <div class="lang-group">
                <v-tooltip
                  v-for="loc in languages"
                  :key="loc.code"
                  top
                >
                  <template #activator="{ on, attrs }">
                    <span
                      class="lang-badge"
                      :class="{ done: hasTranslation(item, loc.code) }"
                      v-bind="attrs"
                      v-on="on"
                    >
                      {{ loc.code.toUpperCase() }}
                    </span>
                  </template>
                  <span>
                    {{ loc.name }}: {{ hasTranslation(item, loc.code) ? 'added' : 'missing' }}
                  </span>
                </v-tooltip>
              </div>
            </div>
          </div>
        </template>

        <!-- Multiple Exams Assigned -->
        <template #item.exams="{ item }">
          <div
            v-if="item.exams && item.exams.length"
            class="exam-list"
          >
            <div class="assigned-exam-count mb-2">
              <v-icon size="15" class="mr-1">
                mdi-book-multiple-outline
              </v-icon>

              {{ item.exams_count != null
                ? item.exams_count
                : item.exams.length }}

              {{ item.exams.length === 1
                ? 'exam assigned'
                : 'exams assigned' }}
            </div>

            <div
              v-for="exam in item.exams"
              :key="exam.id"
              class="exam-item"
            >
              <div class="cell-name">
                {{ exam.name }}
              </div>

              <div
                v-if="exam.category"
                class="cell-sub"
              >
                {{ exam.category.name }}
              </div>
            </div>
          </div>

          <span v-else class="muted">
            No exams assigned
          </span>
        </template>

        <!-- Duration -->
        <template #item.duration_minutes="{ item }">
          <span class="q-chip">
            <v-icon size="14">mdi-clock-outline</v-icon>
            {{ item.duration_minutes || 0 }} min
          </span>
        </template>

        <!-- Questions count -->
        <template #item.questions_count="{ item }">
          <span
            class="q-chip"
            :class="{ zero: !Number(item.questions_count) }"
          >
            <v-icon size="14">
              mdi-help-circle-outline
            </v-icon>

            {{ Number(item.questions_count || 0).toLocaleString() }}

            {{ Number(item.questions_count) === 1
              ? 'question'
              : 'questions' }}
          </span>
        </template>

        <!-- Sort order -->
        <template #item.sort_order="{ item }">
          <span class="order-badge">{{ item.sort_order }}</span>
        </template>

        <!-- Status -->
        <template #item.is_active="{ item }">
          <span class="status-pill" :class="item.is_active ? 'is-on' : 'is-off'">
            <span class="status-dot" />
            {{ item.is_active ? 'Active' : 'Inactive' }}
          </span>
        </template>

        <!-- Actions -->
        <template #item.actions="{ item }">
          <div class="actions-cell">
            <v-tooltip top>
              <template #activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="icon-btn edit"
                  aria-label="Edit subject"
                  v-bind="attrs"
                  v-on="on"
                  @click="editSubject(item)"
                >
                  <v-icon size="18">
                    mdi-pencil-outline
                  </v-icon>
                </v-btn>
              </template>
              <span>Edit</span>
            </v-tooltip>

            <v-tooltip top>
              <template #activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="icon-btn delete"
                  aria-label="Delete subject"
                  v-bind="attrs"
                  v-on="on"
                  @click="askDelete(item)"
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
              {{
                filterCategoryId || filterExamId || search
                  ? 'mdi-magnify-close'
                  : 'mdi-book-open-page-variant-outline'
              }}
            </v-icon>

            <div class="empty-title">
              {{
                filterCategoryId || filterExamId || search
                  ? 'No subjects match your filters'
                  : 'No subjects yet'
              }}
            </div>

            <div class="empty-text">
              {{
                filterCategoryId || filterExamId || search
                  ? 'Try a different category, exam or search term.'
                  : 'Add the first subject for a government exam.'
              }}
            </div>

            <v-btn
              v-if="filterCategoryId || filterExamId || search"
              small
              text
              class="cancel-btn mt-2"
              @click="clearFilters"
            >
              <v-icon left size="18">
                mdi-filter-remove-outline
              </v-icon>

              Clear filters
            </v-btn>

            <v-btn
              v-else
              class="create-btn mt-4"
              @click="openCreateDialog"
            >
              <v-icon left size="18">
                mdi-plus
              </v-icon>

              Add subject
            </v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- ============ CREATE / EDIT DIALOG ============ -->
    <v-dialog v-model="dialog" max-width="720" persistent scrollable>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <div>
            {{ isEdit ? 'Edit subject' : 'Add subject' }}
            <div class="dialog-sub">
              {{ isEdit ? 'Update the details below and save your changes.' : 'Fill in the details below to add a subject to an exam.' }}
            </div>
          </div>
          <v-spacer />
          <v-btn icon small aria-label="Close" :disabled="saving" @click="closeDialog">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="dialog-body">
          <v-form ref="subjectForm">
            <!-- 1. Exams -->
            <section class="form-section">
              <h3 class="section-title">
                Which exams is this for?
              </h3>
              <p class="section-hint">
                Choose one or more government exams. This subject will appear under each of them.
              </p>

              <!-- Field that opens the picker -->
              <v-text-field
                :value="selectedSummary"
                label="Assign Government Exams"
                placeholder="Select Government Exams"
                readonly
                outlined
                dense
                class="dark-field exam-trigger"
                :append-icon="examMenu ? 'mdi-chevron-up' : 'mdi-chevron-down'"
                :error="examError"
                :error-messages="examError ? ['Please select at least one Government Exam'] : []"
                @click="toggleExamPanel"
              />

              <!-- Picker (opens inline, so it can never overflow the dialog) -->
              <v-expand-transition>
                <div v-show="examMenu" class="exam-panel">
                  <v-text-field
                    ref="examSearchInput"
                    v-model="examSearch"
                    placeholder="Search exams..."
                    prepend-inner-icon="mdi-magnify"
                    outlined
                    dense
                    clearable
                    hide-details
                    class="dark-field"
                  />

                  <div class="exam-panel-tools">
                    <span class="exam-panel-count">
                      {{ filteredExams.length }} {{ filteredExams.length === 1 ? 'exam' : 'exams' }}
                    </span>
                    <span>
                      <v-btn
                        text
                        x-small
                        class="tool-btn"
                        :disabled="!filteredExams.length"
                        @click="selectAllFilteredExams"
                      >
                        Select all
                      </v-btn>
                      <v-btn
                        text
                        x-small
                        class="tool-btn"
                        :disabled="!tempExamIds.length"
                        @click="clearTempExams"
                      >
                        Clear
                      </v-btn>
                    </span>
                  </div>

                  <div class="checkbox-list-container">
                    <div
                      v-for="exam in filteredExams"
                      :key="exam.id"
                      class="exam-row"
                      :class="{ 'exam-row--selected': tempExamIds.includes(Number(exam.id)) }"
                    >
                      <v-checkbox
                        v-model="tempExamIds"
                        :value="Number(exam.id)"
                        :label="exam.name"
                        dense
                        hide-details
                        class="exam-checkbox"
                        color="var(--ql-accent)"
                      />
                    </div>

                    <div v-if="filteredExams.length === 0" class="exam-empty">
                      <v-icon size="30" color="var(--ql-faint)">
                        mdi-file-search-outline
                      </v-icon>
                      <div class="mt-2">
                        No exams found
                      </div>
                    </div>
                  </div>

                  <div class="exam-panel-footer">
                    <span class="exam-panel-count">
                      {{ tempExamIds.length }} selected
                    </span>
                    <span>
                      <v-btn text small class="cancel-btn" @click="cancelExamSelection">
                        Cancel
                      </v-btn>
                      <v-btn small class="save-btn" @click="confirmExamSelection">
                        Done
                      </v-btn>
                    </span>
                  </div>
                </div>
              </v-expand-transition>

              <!-- Selected exams -->
              <div v-if="selectedExams.length" class="selected-exams">
                <v-chip
                  v-for="exam in selectedExams"
                  :key="exam.id"
                  small
                  close
                  class="exam-chip"
                  @click:close="removeExam(exam.id)"
                >
                  {{ exam.name }}
                </v-chip>
              </div>
            </section>

            <!-- 2. Names -->
            <section class="form-section">
              <h3 class="section-title">
                Subject name and description
              </h3>
              <p class="section-hint">
                English is required. Add Sinhala and Tamil so every student sees the subject in their language.
              </p>

              <v-tabs
                v-model="languageTab"
                background-color="transparent"
                color="var(--ql-accent)"
                grow
                class="lang-tabs mb-4"
              >
                <v-tab class="lang-tab">
                  English
                  <span class="req">Required</span>
                </v-tab>
                <v-tab class="lang-tab">
                  සිංහල
                  <v-icon v-if="form.translations.si.name" size="14" color="var(--ql-green-text)" class="ml-1">
                    mdi-check-circle
                  </v-icon>
                </v-tab>
                <v-tab class="lang-tab">
                  தமிழ்
                  <v-icon v-if="form.translations.ta.name" size="14" color="var(--ql-green-text)" class="ml-1">
                    mdi-check-circle
                  </v-icon>
                </v-tab>
              </v-tabs>

              <v-tabs-items v-model="languageTab" class="transparent-items">
                <!-- English -->
                <v-tab-item>
                  <v-text-field
                    v-model="form.translations.en.name"
                    label="Subject name (English)"
                    outlined
                    dense
                    class="dark-field mt-1"
                    :rules="[v => !!(v && v.trim()) || 'English subject name is required']"
                  />

                  <v-textarea
                    v-model="form.translations.en.description"
                    label="Description (English)"
                    outlined
                    dense
                    rows="3"
                    class="dark-field"
                  />
                </v-tab-item>

                <!-- Sinhala -->
                <v-tab-item>
                  <v-text-field
                    v-model="form.translations.si.name"
                    label="විෂය නාමය (සිංහල)"
                    outlined
                    dense
                    class="dark-field mt-1"
                  />

                  <v-textarea
                    v-model="form.translations.si.description"
                    label="විස්තරය (සිංහල)"
                    outlined
                    dense
                    rows="3"
                    class="dark-field"
                  />
                </v-tab-item>

                <!-- Tamil -->
                <v-tab-item>
                  <v-text-field
                    v-model="form.translations.ta.name"
                    label="பாடத்தின் பெயர் (தமிழ்)"
                    outlined
                    dense
                    class="dark-field mt-1"
                  />

                  <v-textarea
                    v-model="form.translations.ta.description"
                    label="விளக்கம் (தமிழ்)"
                    outlined
                    dense
                    rows="3"
                    class="dark-field"
                  />
                </v-tab-item>
              </v-tabs-items>
            </section>

            <!-- 3. Image, duration, order, visibility -->
            <section class="form-section">
              <h3 class="section-title">
                Image, duration, order and visibility
              </h3>

              <div v-if="form.icon_preview || form.existing_icon" class="image-preview mt-3">
                <v-img
                  :src="form.icon_preview || form.existing_icon"
                  width="72"
                  height="72"
                  contain
                />
                <span>{{ form.icon_preview ? 'New image' : 'Current image' }}</span>
              </div>

              <v-file-input
                v-model="form.icon_file"
                label="Upload subject image (PNG, JPG or WebP)"
                accept="image/png,image/jpeg,image/webp"
                prepend-icon=""
                prepend-inner-icon="mdi-image-outline"
                outlined
                dense
                show-size
                clearable
                class="dark-field mt-3"
                @change="onSubjectImageSelected"
              />

              <v-text-field
                v-model.number="form.duration_minutes"
                label="Duration (minutes)"
                type="number"
                min="1"
                outlined
                dense
                class="dark-field"
                :rules="[
                  v => Number(v) > 0 || 'Duration must be greater than zero'
                ]"
              />

              <v-text-field
                v-model.number="form.sort_order"
                label="Display order (0 shows first)"
                type="number"
                min="0"
                outlined
                dense
                class="dark-field"
              />

              <div class="active-row">
                <div>
                  <div class="active-title">
                    Active
                  </div>
                  <div class="muted">
                    Inactive subjects are hidden from students.
                  </div>
                </div>
                <v-switch
                  v-model="form.is_active"
                  color="success"
                  inset
                  hide-details
                  class="mt-0 pt-0"
                  :aria-label="form.is_active ? 'Active' : 'Inactive'"
                />
              </div>
            </section>
          </v-form>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />

          <v-btn text class="cancel-btn" :disabled="saving" @click="closeDialog">
            Cancel
          </v-btn>

          <v-btn
            class="save-btn"
            :loading="saving"
            :disabled="saving"
            @click="saveSubject"
          >
            {{ isEdit ? 'Save changes' : 'Create subject' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ DELETE CONFIRM ============ -->
    <v-dialog v-model="deleteDialog" max-width="420" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          Delete this subject?
        </v-card-title>
        <v-card-text class="delete-text">
          <strong>{{ selectedSubject ? selectedSubject.name : '' }}</strong>
          will be removed. This can’t be undone.
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="deleting" @click="deleteDialog = false">
            Keep subject
          </v-btn>
          <v-btn
            class="danger-btn"
            :loading="deleting"
            :disabled="deleting"
            @click="confirmDelete"
          >
            Delete subject
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
export default {
  middleware: 'auth',

  data () {
    return {
      loading: false,
      saving: false,
      deleting: false,
      dialog: false,
      deleteDialog: false,
      selectedSubject: null,
      isEdit: false,

      languageTab: 0,

      languages: [
        { code: 'en', name: 'English' },
        { code: 'si', name: 'Sinhala' },
        { code: 'ta', name: 'Tamil' }
      ],

      subjects: [],
      exams: [],
      categories: [],

      filterCategoryId: null,
      filterExamId: null,
      search: '',

      tablePage: 1,

      subjectStats: {
        total_subjects: 0,
        active_subjects: 0,
        inactive_subjects: 0,
        total_exams: 0,
        total_questions: 0
      },

      // === EXAM PICKER (inline, searchable, multi-select) ===
      examMenu: false,
      examSearch: '',
      tempExamIds: [],
      examSubmitAttempted: false,

      form: {
        id: null,
        government_exam_ids: [],

        translations: {
          en: { name: '', description: '' },
          si: { name: '', description: '' },
          ta: { name: '', description: '' }
        },

        duration_minutes: 90,
        sort_order: 0,
        is_active: true,
        icon_file: null,
        existing_icon: null,
        icon_preview: null
      },

      headers: [
        { text: 'Subject', value: 'name' },
        { text: 'Government exams', value: 'exams', sortable: false },
        { text: 'Duration', value: 'duration_minutes' },
        { text: 'Questions', value: 'questions_count' },
        { text: 'Order', value: 'sort_order' },
        { text: 'Status', value: 'is_active' },
        { text: 'Actions', value: 'actions', sortable: false, align: 'end' }
      ]
    }
  },

  computed: {
    // Actual database statistics.
    stats () {
      return [
        {
          label: 'Subjects',
          value: Number(
            this.subjectStats.total_subjects || 0
          ).toLocaleString(),
          icon: 'mdi-book-multiple-outline',
          cls: 'blue'
        },
        {
          label: 'Active',
          value: Number(
            this.subjectStats.active_subjects || 0
          ).toLocaleString(),
          icon: 'mdi-check-circle-outline',
          cls: 'green'
        },
        {
          label: 'Total questions',
          value: Number(
            this.subjectStats.total_questions || 0
          ).toLocaleString(),
          icon: 'mdi-help-circle-outline',
          cls: 'violet'
        }
      ]
    },

    // Exams available in the toolbar filter.
    availableFilterExams () {
      if (!this.filterCategoryId) {
        return this.exams
      }

      return this.exams.filter((exam) => {
        const categoryId = exam.category_id ||
          (exam.category && exam.category.id)

        return Number(categoryId) ===
          Number(this.filterCategoryId)
      })
    },

    // Filter the complete subjects list.
    filteredSubjects () {
      let items = this.subjects

      // Category and exam filters.
      if (this.filterCategoryId || this.filterExamId) {
        items = items.filter((subject) => {
          const assignedExams = subject.exams || []

          return assignedExams.some((exam) => {
            const categoryId = exam.category_id ||
              (exam.category && exam.category.id)

            const matchesCategory =
              !this.filterCategoryId ||
              Number(categoryId) ===
                Number(this.filterCategoryId)

            const matchesExam =
              !this.filterExamId ||
              Number(exam.id) ===
                Number(this.filterExamId)

            return matchesCategory && matchesExam
          })
        })
      }

      // Multilingual search.
      const q = String(this.search || '')
        .toLowerCase()
        .trim()

      if (q) {
        items = items.filter((subject) => {
          const translationNames = (
            subject.translations || []
          ).map(translation => translation.name)

          const examNames = (
            subject.exams || []
          ).map(exam => exam.name)

          const categoryNames = (
            subject.exams || []
          ).map(exam =>
            exam.category && exam.category.name
          )

          return [
            subject.name,
            subject.slug,
            ...translationNames,
            ...examNames,
            ...categoryNames
          ].some(value =>
            String(value || '')
              .toLowerCase()
              .includes(q)
          )
        })
      }

      return items
    },

    // Search inside the create/edit exam picker.
    filteredExams () {
      const q = String(this.examSearch || '')
        .toLowerCase()
        .trim()

      if (!q) {
        return this.exams
      }

      return this.exams.filter((exam) => {
        const translations = (
          exam.translations || []
        ).map(translation => translation.name)

        return [
          exam.name,
          exam.slug,
          exam.exam_type,
          exam.category && exam.category.name,
          ...translations
        ].some(value =>
          String(value || '')
            .toLowerCase()
            .includes(q)
        )
      })
    },

    selectedExamNames () {
      return this.selectedExams
        .map(exam => exam.name)
        .join(', ')
    },

    selectedExams () {
      const ids = (
        this.form.government_exam_ids || []
      ).map(Number)

      return this.exams.filter(exam =>
        ids.includes(Number(exam.id))
      )
    },

    selectedSummary () {
      const count = (
        this.form.government_exam_ids || []
      ).length

      if (!count) {
        return ''
      }

      if (
        count === 1 &&
        this.selectedExams.length === 1
      ) {
        return this.selectedExams[0].name
      }

      return `${count} exams selected`
    },

    examError () {
      return this.examSubmitAttempted &&
        (this.form.government_exam_ids || []).length === 0
    }
  },

  watch: {
    filterCategoryId () {
      this.filterExamId = null
      this.tablePage = 1
    },

    filterExamId () {
      this.tablePage = 1
    },

    search () {
      this.tablePage = 1
    }
  },

  mounted () {
    this.refreshData()
  },

  beforeDestroy () {
    if (this.form.icon_preview) {
      URL.revokeObjectURL(this.form.icon_preview)
    }
  },

  methods: {
    notify (type, message) {
      if (this.$toast && typeof this.$toast[type] === 'function') {
        this.$toast[type](message)
      } else {
        console.log(message)
      }
    },

    hasTranslation (subject, locale) {
      // Root-level name counts as English translation
      if (locale === 'en' && subject.name && subject.name.trim()) {
        return true
      }
      const translation = (subject.translations || []).find(
        item => item.locale === locale
      )
      if (!translation) { return false }
      return Boolean(translation.name && translation.name.trim())
    },

    clearFilters () {
      this.filterCategoryId = null
      this.filterExamId = null
      this.search = ''
      this.tablePage = 1
    },

    async refreshData () {
      await Promise.all([
        this.loadExams(),
        this.loadSubjects()
      ])
    },

    async loadExams () {
      try {
        const response = await this.$axios.get(
          '/admin/government-exams',
          {
            params: {
              all: 1
            }
          }
        )

        const result = response.data.data

        // Load every government exam.
        this.exams = Array.isArray(result)
          ? result
          : (result && Array.isArray(result.data))
            ? result.data
            : []

        // Build category options from government exams.
        const categoryMap = new Map()

        this.exams.forEach((exam) => {
          if (exam.category && exam.category.id) {
            categoryMap.set(
              Number(exam.category.id),
              {
                id: Number(exam.category.id),
                name: exam.category.name
              }
            )
          }
        })

        this.categories = Array.from(
          categoryMap.values()
        ).sort((a, b) =>
          String(a.name || '').localeCompare(
            String(b.name || '')
          )
        )
      } catch (error) {
        console.error(
          'Failed to load Government Exams:',
          error.response || error
        )

        this.notify(
          'error',
          'Failed to load Government Exams'
        )
      }
    },

    async loadSubjects () {
      this.loading = true

      try {
        const response = await this.$axios.get(
          '/admin/government-exam-subjects',
          {
            params: {
              all: 1
            }
          }
        )

        const result = response.data.data
        const stats = response.data.stats || {}

        // Load all government exam subjects.
        this.subjects = Array.isArray(result)
          ? result
          : (result && Array.isArray(result.data))
            ? result.data
            : []

        // Actual database statistics.
        this.subjectStats = {
          total_subjects:
            stats.total_subjects ??
            result?.total ??
            this.subjects.length,

          active_subjects:
            stats.active_subjects ??
            this.subjects.filter(
              subject => subject.is_active
            ).length,

          inactive_subjects:
            stats.inactive_subjects ??
            this.subjects.filter(
              subject => !subject.is_active
            ).length,

          total_exams:
            stats.total_exams ??
            this.exams.length,

          total_questions:
            stats.total_questions ??
            this.subjects.reduce(
              (sum, subject) =>
                sum + Number(
                  subject.questions_count || 0
                ),
              0
            )
        }
      } catch (error) {
        console.error(
          'Failed to load subjects:',
          error.response || error
        )

        this.notify(
          'error',
          'Failed to load Government Exam Subjects'
        )
      } finally {
        this.loading = false
      }
    },

    onSubjectImageSelected (file) {
      if (this.form.icon_preview) {
        URL.revokeObjectURL(this.form.icon_preview)
        this.form.icon_preview = null
      }
      if (!file) {
        this.form.icon_file = null
        return
      }
      this.form.icon_file = file
      this.form.icon_preview = URL.createObjectURL(file)
    },

    /* ---------------------- Exam picker ---------------------- */

    toggleExamPanel () {
      if (this.examMenu) {
        this.cancelExamSelection()
        return
      }

      this.tempExamIds = [...(this.form.government_exam_ids || [])]
      this.examSearch = ''
      this.examMenu = true

      this.$nextTick(() => {
        const input = this.$refs.examSearchInput
        if (input && typeof input.focus === 'function') { input.focus() }
      })
    },

    confirmExamSelection () {
      this.form.government_exam_ids = [...this.tempExamIds]
      this.examMenu = false
      this.examSearch = ''
    },

    cancelExamSelection () {
      this.tempExamIds = [...(this.form.government_exam_ids || [])]
      this.examMenu = false
      this.examSearch = ''
    },

    selectAllFilteredExams () {
      const ids = new Set(this.tempExamIds)
      this.filteredExams.forEach(exam => ids.add(Number(exam.id)))
      this.tempExamIds = [...ids]
    },

    clearTempExams () {
      this.tempExamIds = []
    },

    removeExam (examId) {
      this.form.government_exam_ids = (this.form.government_exam_ids || [])
        .filter(id => Number(id) !== Number(examId))
      this.tempExamIds = [...this.form.government_exam_ids]
    },

    resetForm () {
      if (this.form.icon_preview) {
        URL.revokeObjectURL(this.form.icon_preview)
      }

      this.languageTab = 0
      this.examMenu = false
      this.examSearch = ''
      this.examSubmitAttempted = false

      this.tempExamIds = this.filterExamId ? [Number(this.filterExamId)] : []

      this.form = {
        id: null,
        government_exam_ids: [...this.tempExamIds],
        translations: {
          en: { name: '', description: '' },
          si: { name: '', description: '' },
          ta: { name: '', description: '' }
        },
        duration_minutes: 90,
        sort_order: 0,
        is_active: true,
        icon_file: null,
        existing_icon: null,
        icon_preview: null
      }

      if (this.$refs.subjectForm) {
        this.$refs.subjectForm.resetValidation()
      }
    },

    openCreateDialog () {
      this.isEdit = false
      this.resetForm()
      this.dialog = true
    },

    editSubject (subject) {
      this.isEdit = true
      this.languageTab = 0
      this.examMenu = false
      this.examSearch = ''
      this.examSubmitAttempted = false

      // Build translations with root-level name as fallback for English
      const translations = {
        en: {
          name: subject.name || '',
          description: subject.description || ''
        },
        si: { name: '', description: '' },
        ta: { name: '', description: '' }
      }

      ;(subject.translations || []).forEach((translation) => {
        const locale = translation.locale
        if (translations[locale]) {
          translations[locale] = {
            name: translation.name || '',
            description: translation.description || ''
          }
        }
      })

      // Load assigned government exams (prefer pivot exams array)
      let assignedExamIds = []

      if (Array.isArray(subject.exams)) {
        assignedExamIds = subject.exams.map(
          exam => Number(exam.id)
        )
      } else if (subject.government_exam_id) {
        assignedExamIds = [
          Number(subject.government_exam_id)
        ]
      }

      this.tempExamIds = [...assignedExamIds]

      this.form = {
        id: subject.id,
        government_exam_ids: [...assignedExamIds],
        translations,
        duration_minutes: Number(subject.duration_minutes) || 90,
        sort_order: Number(subject.sort_order) || 0,
        is_active: Boolean(subject.is_active),
        icon_file: null,
        existing_icon: subject.icon || null,
        icon_preview: null
      }

      this.dialog = true

      this.$nextTick(() => {
        if (this.$refs.subjectForm) {
          this.$refs.subjectForm.resetValidation()
        }
      })
    },

    closeDialog () {
      if (this.form.icon_preview) {
        URL.revokeObjectURL(this.form.icon_preview)
      }
      this.dialog = false
      this.resetForm()
    },

    async saveSubject () {
      // Apply pending exam selections before saving.
      if (this.examMenu) {
        this.confirmExamSelection()
      }

      this.examSubmitAttempted = true

      const formValid = this.$refs.subjectForm.validate()

      const examsValid = (
        this.form.government_exam_ids || []
      ).length > 0

      const enName = String(
        this.form.translations.en.name || ''
      ).trim()

      if (!enName) {
        this.languageTab = 0
        this.notify('error', 'English subject name is required')
        return
      }

      if (!formValid || !examsValid) {
        return
      }

      try {
        this.saving = true
        const formData = new FormData()

        this.form.government_exam_ids.forEach((examId) => {
          formData.append('government_exam_ids[]', examId)
        })

        // Root-level name/description (English)
        formData.append('name', this.form.translations.en.name.trim())
        formData.append('description', this.form.translations.en.description || '')

        // Submit all locales, including cleared translations.
        const locales = ['en', 'si', 'ta']

        locales.forEach((locale) => {
          const translation = this.form.translations[locale]

          const name = String(
            translation.name || ''
          ).trim()

          const description = translation.description || ''

          formData.append(
            `translations[${locale}][name]`,
            name
          )

          formData.append(
            `translations[${locale}][description]`,
            description
          )
        })

        formData.append('duration_minutes', Number(this.form.duration_minutes) || 90)
        formData.append('sort_order', Number(this.form.sort_order) || 0)
        formData.append('is_active', this.form.is_active ? '1' : '0')

        if (this.form.icon_file) {
          formData.append('icon', this.form.icon_file)
        }

        let response

        if (this.isEdit) {
          formData.append('_method', 'PUT')
          response = await this.$axios.post(
            `/admin/government-exam-subjects/${this.form.id}`,
            formData
          )
        } else {
          response = await this.$axios.post(
            '/admin/government-exam-subjects',
            formData
          )
        }

        const savedSubject = response.data.data

        // Automatically display newly created subjects.
        if (!this.isEdit) {
          this.filterCategoryId = null
          this.filterExamId = null

          this.search = (
            savedSubject && savedSubject.name
          ) || this.form.translations.en.name.trim()

          this.tablePage = 1
        }

        this.notify(
          'success',
          response.data.message || 'Subject saved successfully'
        )

        this.closeDialog()

        // Refresh subjects, exam assignments and statistics.
        await this.refreshData()
      } catch (error) {
        console.error('Failed to save subject:', error.response || error)
        const data = error.response && error.response.data
        let message = (data && data.message) || 'Failed to save subject'

        if (data && data.errors) {
          const firstField = Object.keys(data.errors)[0]
          if (firstField && data.errors[firstField].length) {
            message = data.errors[firstField][0]
          }
        }
        this.notify('error', message)
      } finally {
        this.saving = false
      }
    },

    askDelete (subject) {
      this.selectedSubject = subject
      this.deleteDialog = true
    },

    async confirmDelete () {
      const subject = this.selectedSubject
      if (!subject) { return }

      try {
        this.deleting = true
        const response = await this.$axios.delete(
          `/admin/government-exam-subjects/${subject.id}`
        )

        this.notify('success', response.data.message || 'Subject deleted successfully')
        this.deleteDialog = false
        this.selectedSubject = null
        await this.refreshData()
      } catch (error) {
        console.error('Failed to delete subject:', error.response || error)
        const message =
          (error.response && error.response.data && error.response.data.message) ||
          'Failed to delete subject'
        this.notify('error', message)
      } finally {
        this.deleting = false
      }
    }
  }
}
</script>

<style scoped>
/* Table Exam list styling */
.exam-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 4px 0;
}

.exam-item {
  padding: 6px 10px;
  border-radius: 6px;
  background: var(--ql-hover);
  border-left: 2px solid var(--ql-accent);
}

.exam-item .cell-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--ql-text-2);
}

.exam-item .cell-sub {
  font-size: 11px;
  color: var(--ql-muted);
}

/* Assigned government exams count */
.assigned-exam-count {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 5px 9px;
  border-radius: 7px;
  background: rgba(34, 211, 238, 0.08);
  color: var(--ql-accent);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.assigned-exam-count .v-icon {
  color: inherit;
}

/* ========================================================= */
/* EXAM PICKER (inline) */
/* ========================================================= */
.exam-trigger ::v-deep input { cursor: pointer; }
.exam-trigger ::v-deep .v-input__slot { cursor: pointer; }

.exam-panel {
  margin: 2px 0 12px;
  padding: 12px;
  border: 1px solid var(--ql-accent-border);
  border-radius: 10px;
  background: var(--ql-subtle);
}

.exam-panel-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 10px 2px 4px;
}

.exam-panel-count { color: var(--ql-muted); font-size: 12px; font-weight: 600; }

.tool-btn {
  color: var(--ql-accent) !important;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}

.checkbox-list-container {
  max-height: 240px;
  overflow-y: auto;
  padding-right: 4px;
  color-scheme: dark;
}

.checkbox-list-container::-webkit-scrollbar { width: 6px; }
.checkbox-list-container::-webkit-scrollbar-track {
  background: var(--ql-field-bg);
  border-radius: 4px;
}
.checkbox-list-container::-webkit-scrollbar-thumb {
  background: var(--ql-border-strong);
  border-radius: 4px;
}
.checkbox-list-container::-webkit-scrollbar-thumb:hover { background: var(--ql-faint); }

.exam-row {
  border-radius: 8px;
  border: 1px solid transparent;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.exam-row:hover { background: var(--ql-hover); }
.exam-row--selected {
  background: var(--ql-accent-soft);
  border-color: var(--ql-accent-border);
}

.exam-checkbox { margin: 0 !important; padding: 0 !important; }
.exam-checkbox ::v-deep .v-input__slot { width: 100%; padding: 8px 10px; margin: 0; cursor: pointer; }
.exam-checkbox ::v-deep .v-label { color: var(--ql-text-2) !important; font-size: 14px; }
.exam-checkbox ::v-deep .v-icon { color: var(--ql-faint) !important; }
.exam-checkbox.v-input--is-label-active ::v-deep .v-icon { color: var(--ql-accent) !important; }

.exam-empty {
  text-align: center;
  padding: 24px 12px;
  color: var(--ql-faint);
  font-size: 13.5px;
}

.exam-panel-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--ql-border);
}

.selected-exams { display: flex; flex-wrap: wrap; gap: 8px; margin: 4px 0 10px; }
.exam-chip {
  max-width: 100%;
  background: var(--ql-accent-soft) !important;
  color: var(--ql-accent) !important;
  font-weight: 600;
}
.exam-chip ::v-deep .v-chip__content { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.exam-chip ::v-deep .v-icon { color: var(--ql-accent) !important; }

/* ========================================================= */
/* GENERAL LAYOUT & UTILS */
/* ========================================================= */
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
  max-width: 600px;
  margin: 6px 0 0;
}
.muted { color: var(--ql-faint); font-size: 13px; }

/* Buttons */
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
.search-btn {
  height: 40px !important;
  color: var(--ql-accent) !important;
  border-color: var(--ql-accent-border) !important;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}
.danger-btn {
  background: var(--ql-red) !important;
  color: #fff !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.icon-btn.edit   { color: var(--ql-amber-text) !important; }
.icon-btn.delete { color: var(--ql-red) !important; }
.icon-btn:hover  { background: var(--ql-hover); }

/* Stats */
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
.stat-icon.blue   { background: var(--ql-blue-soft); color: var(--ql-blue-text); }
.stat-icon.green  { background: var(--ql-green-soft); color: var(--ql-green-text); }
.stat-icon.violet { background: var(--ql-violet-soft); color: var(--ql-violet-text); }
.stat-icon .v-icon { color: inherit !important; }
.stat-value {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.1;
}
.stat-label { color: var(--ql-muted); font-size: 12.5px; margin-top: 2px; }

/* Panel / toolbar */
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
  flex-wrap: wrap;
  gap: 10px;
  flex: 1 1 560px;
  justify-content: flex-end;
}

/* Category filter */
.category-field {
  flex: 0 1 200px;
  min-width: 180px;
  max-width: 240px;
}

/* Government exam filter */
.exam-field {
  flex: 0 1 240px;
  min-width: 200px;
  max-width: 280px;
}

.search-field {
  flex: 0 1 240px;
  min-width: 200px;
  max-width: 280px;
}

@media (max-width: 768px) {
  .toolbar-right {
    width: 100%;
  }

  .category-field,
  .exam-field,
  .search-field {
    min-width: 100%;
    max-width: 100%;
    flex: 1 1 100%;
  }
}

/* Fields */
.dark-field ::v-deep .v-input__control .v-input__slot {
  background: var(--ql-field-bg) !important;
  border-radius: 8px;
}
.dark-field ::v-deep fieldset { border-color: var(--ql-border-strong) !important; }
.dark-field ::v-deep input,
.dark-field ::v-deep textarea,
.dark-field ::v-deep .v-select__selection { color: var(--ql-text) !important; }
.dark-field ::v-deep .v-label { color: var(--ql-muted) !important; }
.dark-field.v-input--is-focused ::v-deep fieldset { border-color: var(--ql-accent) !important; }
.dark-field ::v-deep .v-icon { color: var(--ql-faint) !important; }
.dark-field.error--text ::v-deep fieldset { border-color: var(--ql-red) !important; }

::v-deep .v-menu__content .v-list { background: var(--ql-surface-solid) !important; }
::v-deep .v-menu__content .v-list-item__title { color: var(--ql-text-2) !important; }
::v-deep .v-menu__content .v-list-item--active { background: var(--ql-accent-soft) !important; }
::v-deep .v-menu__content .v-list-item:hover { background: var(--ql-hover) !important; }

/* Table */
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

.subject-cell { display: flex; align-items: center; gap: 14px; min-width: 240px; }
.subject-tile {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 50px;
  height: 50px;
  border-radius: 12px;
  background: var(--ql-hover);
  border: 1px solid var(--ql-border-strong);
}
.cell-name { color: var(--ql-text); font-weight: 600; font-size: 14.5px; line-height: 1.3; }
.cell-sub { color: var(--ql-faint); font-size: 12px; margin-top: 2px; }

.lang-group { display: flex; gap: 4px; margin-top: 6px; }
.lang-badge {
  padding: 1px 7px;
  border-radius: 6px;
  border: 1px dashed var(--ql-border-strong);
  color: var(--ql-faint);
  font-size: 10.5px;
  font-weight: 700;
  cursor: default;
}
.lang-badge.done {
  border: 1px solid var(--ql-green-border);
  background: var(--ql-green-soft);
  color: var(--ql-green-text);
}

.q-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--ql-indigo-soft);
  color: var(--ql-indigo-text);
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
}
.q-chip .v-icon { color: inherit !important; }
.q-chip.zero { background: var(--ql-neutral-soft); color: var(--ql-muted); }

.order-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  background: var(--ql-neutral-soft);
  color: var(--ql-text-2);
  font-weight: 600;
  font-size: 13px;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
}
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.status-pill.is-on  { background: var(--ql-green-soft); color: var(--ql-green-text); }
.status-pill.is-off { background: var(--ql-red-soft); color: var(--ql-red); }

.actions-cell { display: inline-flex; gap: 2px; }

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 44px 16px;
  text-align: center;
}
.empty-title { color: var(--ql-text-2); font-weight: 600; font-size: 16px; margin-top: 10px; }
.empty-text { color: var(--ql-faint); font-size: 13.5px; margin-top: 4px; }

/* Dialogs */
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
.dialog-body { padding: 8px 24px !important; max-height: 68vh; color-scheme: dark; }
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

.lang-tabs ::v-deep .v-tabs-bar { background: transparent !important; }
.lang-tab {
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
  color: var(--ql-muted) !important;
}
.lang-tab.v-tab--active { color: var(--ql-accent) !important; }
.req {
  margin-left: 8px;
  padding: 1px 7px;
  border-radius: 6px;
  background: var(--ql-amber-soft);
  color: var(--ql-amber-text);
  font-size: 10.5px;
}
.transparent-items { background: transparent !important; }

.image-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--ql-muted);
  font-size: 13px;
}
.image-preview .v-image {
  flex: 0 0 72px;
  border-radius: 10px;
  background: var(--ql-hover);
}

.active-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 14px;
  margin-bottom: 8px;
  border: 1px solid var(--ql-border);
  border-radius: 10px;
}
.active-title { color: var(--ql-text-2); font-weight: 600; font-size: 14px; }
.delete-text { color: var(--ql-text-2) !important; font-size: 14.5px; }
.delete-text strong { color: var(--ql-text); }
</style>
