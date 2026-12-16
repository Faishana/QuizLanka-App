<template>
  <div>
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <h1 class="page-title">
          Upcoming government exams
        </h1>
        <p class="page-subtitle">
          Schedule the dates of government exams that are already registered, and add notes students should know about.
        </p>
      </div>

      <v-btn class="create-btn" large @click="openCreateDialog">
        <v-icon left size="18">
          mdi-plus
        </v-icon>
        Schedule exam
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
          Exam schedule
        </div>

        <div class="toolbar-right">
          <v-select
            v-model="filterCategory"
            :items="categories"
            item-text="name"
            item-value="id"
            placeholder="All categories"
            prepend-inner-icon="mdi-shape-outline"
            outlined
            dense
            clearable
            hide-details
            class="dark-field filter-field"
            @change="loadUpcomingExams"
          />

          <v-select
            v-model="filterStatus"
            :items="statusOptions"
            item-text="text"
            item-value="value"
            placeholder="All dates"
            prepend-inner-icon="mdi-calendar-clock-outline"
            outlined
            dense
            clearable
            hide-details
            class="dark-field status-field"
            @change="loadUpcomingExams"
          />

          <v-text-field
            v-model="search"
            placeholder="Search exams"
            prepend-inner-icon="mdi-magnify"
            outlined
            dense
            hide-details
            clearable
            class="dark-field search-field"
          />
        </div>
      </div>

      <!-- ============ TABLE ============ -->
      <v-data-table
        :headers="headers"
        :items="upcomingExams"
        :search="search"
        :custom-filter="customFilter"
        :loading="loading"
        :items-per-page="10"
        :footer-props="{ itemsPerPageOptions: [10, 25, 50], itemsPerPageText: 'Schedules per page' }"
        loading-text="Loading schedules…"
        class="dark-table"
      >
        <!-- Exam -->
        <template v-slot:item.exam="{ item }">
          <div class="cell-name">
            {{ item.exam ? item.exam.name : '—' }}
          </div>
          <div v-if="item.exam && item.exam.slug" class="cell-sub">
            {{ item.exam.slug }}
          </div>
        </template>

        <!-- Category -->
        <template v-slot:item.category="{ item }">
          <span v-if="item.category" class="cat-chip">
            {{ item.category.name }}
          </span>
          <span v-else class="muted">No category</span>
        </template>

        <!-- Exam date -->
        <template v-slot:item.exam_date="{ item }">
          <div class="date-cell">
            <span class="date-tile" :class="{ past: getStatus(item) === 'Past' }">
              <span class="date-month">{{ dateParts(item.exam_date).month }}</span>
              <span class="date-day">{{ dateParts(item.exam_date).day }}</span>
            </span>
            <div>
              <div class="cell-name">
                {{ formatDate(item.exam_date) }}
              </div>
              <div class="cell-sub" :class="{ soon: isSoon(item) }">
                {{ relativeDate(item) }}
              </div>
            </div>
          </div>
        </template>

        <!-- Status -->
        <template v-slot:item.status="{ item }">
          <span class="status-pill" :class="getStatus(item) === 'Upcoming' ? 'is-on' : 'is-past'">
            <span class="status-dot" />
            {{ getStatus(item) }}
          </span>
        </template>

        <!-- Notes (English only) -->
        <template v-slot:item.note="{ item }">
          <div v-if="englishNote(item)" class="note-text">
            {{ englishNote(item) }}
          </div>
          <span v-else class="muted">No note</span>
        </template>

        <!-- Actions -->
        <template v-slot:item.actions="{ item }">
          <div class="actions-cell">
            <v-tooltip top>
              <template v-slot:activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="icon-btn edit"
                  aria-label="Edit exam schedule"
                  v-bind="attrs"
                  v-on="on"
                  @click="editUpcomingExam(item)"
                >
                  <v-icon size="18">
                    mdi-pencil-outline
                  </v-icon>
                </v-btn>
              </template>
              <span>Edit schedule</span>
            </v-tooltip>

            <v-tooltip top>
              <template v-slot:activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="icon-btn delete"
                  aria-label="Delete schedule"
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

        <!-- Empty -->
        <template v-slot:no-data>
          <div class="empty-state">
            <v-icon size="44" color="#475569">
              mdi-calendar-blank-outline
            </v-icon>
            <div class="empty-title">
              {{ filterCategory || filterStatus ? 'No schedules match these filters' : 'No exams scheduled yet' }}
            </div>
            <div class="empty-text">
              {{ filterCategory || filterStatus ? 'Try another category or date filter.' : 'Schedule a registered exam so students know when it takes place.' }}
            </div>
            <v-btn
              v-if="filterCategory || filterStatus"
              small
              text
              class="cancel-btn mt-2"
              @click="clearFilters"
            >
              Clear filters
            </v-btn>
            <v-btn v-else class="create-btn mt-4" @click="openCreateDialog">
              <v-icon left size="18">
                mdi-plus
              </v-icon>
              Schedule exam
            </v-btn>
          </div>
        </template>

        <template v-slot:no-results>
          <div class="empty-state">
            <v-icon size="40" color="#475569">
              mdi-magnify-close
            </v-icon>
            <div class="empty-title">
              No matching schedules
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

    <!-- ============ CREATE / EDIT DIALOG ============ -->
    <v-dialog v-model="dialog" max-width="660" persistent scrollable>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <div>
            {{ isEdit ? 'Edit exam schedule' : 'Schedule an exam' }}
            <div class="dialog-sub">
              {{ isEdit
                ? 'Update the exam category, government exam, exam date and notes students see.'
                : 'Pick a registered exam, set its date and add notes.'
              }}
            </div>
          </div>
          <v-spacer />
          <v-btn icon small aria-label="Close" :disabled="saving" @click="closeDialog">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="dialog-body">
          <v-form ref="scheduleForm" v-model="valid">
            <!-- 1. Exam + date -->
            <section class="form-section">
              <h3 class="section-title mb-4">
                Exam and date
              </h3>

              <v-alert
                v-if="isEdit"
                dense
                text
                type="info"
                class="mb-4"
              >
                You can change the exam category, government exam, exam date and student notes.
                Selecting a new category will require you to select a government exam from that category.
              </v-alert>

              <!-- Category (Autocomplete) — editable in both create & edit -->
              <v-autocomplete
                v-model="form.category_id"
                :items="categories"
                item-text="name"
                item-value="id"
                label="Search exam category"
                placeholder="Type category name..."
                prepend-inner-icon="mdi-magnify"
                outlined
                dense
                clearable
                hide-details="auto"
                :rules="[rules.required]"
                :search-input.sync="categorySearch"
                no-data-text="No matching categories found"
                class="dark-field mb-4"
                @change="onCategoryChanged"
              />

              <!-- Government exam (Autocomplete) — editable in both create & edit -->
              <v-autocomplete
                v-model="form.government_exam_id"
                :items="availableExams"
                item-text="name"
                item-value="id"
                label="Search government exam"
                :placeholder="form.category_id
                  ? 'Type exam name to search...'
                  : 'Choose a category first'"
                prepend-inner-icon="mdi-magnify"
                outlined
                dense
                clearable
                :loading="loadingAvailableExams"
                :disabled="!form.category_id || loadingAvailableExams"
                :rules="[rules.required]"
                :search-input.sync="examSearch"
                no-data-text="No matching government exams found"
                hide-details="auto"
                class="dark-field mb-4"
              >
                <template v-slot:item="{ item }">
                  <div class="py-1">
                    <div class="font-weight-medium text-white">
                      {{ item.name }}
                    </div>
                    <small class="grey--text">
                      {{ item.slug }}
                    </small>
                  </div>
                </template>

                <template v-slot:selection="{ item }">
                  <span class="text-white">{{ item.name }}</span>
                </template>
              </v-autocomplete>

              <v-alert
                v-if="form.category_id && !availableExams.length && !loadingAvailableExams"
                type="info"
                dense
                text
                class="mb-4"
              >
                No active government exams are registered under this category.
                Register an exam under Government Exams first.
              </v-alert>

              <!-- Exam date (Menu) -->
              <v-menu
                v-model="dateMenu"
                :close-on-content-click="false"
                transition="scale-transition"
                offset-y
                min-width="auto"
              >
                <template v-slot:activator="{ on, attrs }">
                  <v-text-field
                    v-model="form.exam_date"
                    label="Exam date"
                    prepend-inner-icon="mdi-calendar"
                    outlined
                    dense
                    readonly
                    clearable
                    :rules="[rules.required]"
                    class="dark-field"
                    v-bind="attrs"
                    v-on="on"
                    @click:clear="form.exam_date = null"
                  />
                </template>

                <v-date-picker
                  v-model="form.exam_date"
                  dark
                  color="#22D3EE"
                  @input="dateMenu = false"
                />
              </v-menu>
            </section>

            <v-divider class="my-6" style="border-color: rgba(255,255,255,0.1);" />

            <!-- 2. Notes -->
            <section class="form-section">
              <h3 class="section-title">
                Notes for students
              </h3>
              <p class="section-hint mb-4">
                Optional. Add anything useful, such as the application deadline or where to find the syllabus.
              </p>

              <v-tabs
                v-model="noteTab"
                background-color="transparent"
                color="#22D3EE"
                grow
                class="lang-tabs mb-2"
              >
                <v-tab v-for="loc in languages" :key="loc.code" class="lang-tab">
                  {{ loc.label }}
                  <v-icon
                    v-if="form.translations[loc.code].note"
                    size="14"
                    color="#34D399"
                    class="ml-1"
                  >
                    mdi-check-circle
                  </v-icon>
                </v-tab>
              </v-tabs>

              <v-tabs-items v-model="noteTab" class="transparent-items">
                <!-- English -->
                <v-tab-item>
                  <v-textarea
                    v-model="form.translations.en.note"
                    label="English note"
                    placeholder="Enter exam information in English…"
                    outlined
                    dense
                    rows="3"
                    auto-grow
                    counter="2000"
                    maxlength="2000"
                    class="dark-field"
                  />
                </v-tab-item>

                <!-- Sinhala -->
                <v-tab-item>
                  <v-textarea
                    v-model="form.translations.si.note"
                    label="සිංහල සටහන"
                    placeholder="විභාගය පිළිබඳ තොරතුරු සිංහලෙන් ඇතුළත් කරන්න…"
                    outlined
                    dense
                    rows="3"
                    auto-grow
                    counter="2000"
                    maxlength="2000"
                    class="dark-field"
                  />
                </v-tab-item>

                <!-- Tamil -->
                <v-tab-item>
                  <v-textarea
                    v-model="form.translations.ta.note"
                    label="தமிழ் குறிப்பு"
                    placeholder="தேர்வு தொடர்பான தகவல்களை தமிழில் உள்ளிடவும்…"
                    outlined
                    dense
                    rows="3"
                    auto-grow
                    counter="2000"
                    maxlength="2000"
                    class="dark-field"
                  />
                </v-tab-item>
              </v-tabs-items>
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
            :disabled="saving || loadingAvailableExams"
            @click="saveUpcomingExam"
          >
            {{ isEdit ? 'Update schedule' : 'Save schedule' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ DELETE CONFIRM ============ -->
    <v-dialog v-model="deleteDialog" max-width="440" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          Delete this schedule?
        </v-card-title>

        <v-card-text class="delete-text">
          The schedule for
          <strong>{{ selectedExam && selectedExam.exam ? selectedExam.exam.name : '' }}</strong>
          on
          <strong>{{ selectedExam ? formatDate(selectedExam.exam_date) : '' }}</strong>
          will be removed. This can’t be undone.
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="deleting" @click="deleteDialog = false">
            Keep schedule
          </v-btn>
          <v-btn
            class="danger-btn"
            :loading="deleting"
            :disabled="deleting"
            @click="deleteUpcomingExam"
          >
            Delete schedule
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Snackbar -->
    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      timeout="3500"
      top
    >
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
  name: 'UpcomingGovernmentExamsPage',

  data () {
    return {
      loading: false,
      saving: false,
      deleting: false,
      loadingAvailableExams: false,

      dialog: false,
      deleteDialog: false,
      dateMenu: false,

      isEdit: false,
      valid: false,
      search: '',
      categorySearch: '',
      examSearch: '',
      noteTab: 0,

      languages: [
        { code: 'en', label: 'English' },
        { code: 'si', label: 'සිංහල' },
        { code: 'ta', label: 'தமிழ்' }
      ],

      categories: [],
      upcomingExams: [],
      availableExams: [],

      filterCategory: null,
      filterStatus: null,

      selectedExam: null,

      headers: [
        { text: 'Government exam', value: 'exam', sortable: true },
        { text: 'Category', value: 'category', sortable: true },
        { text: 'Exam date', value: 'exam_date', sortable: true },
        { text: 'Status', value: 'status', sortable: false },
        { text: 'Notes', value: 'note', sortable: false },
        { text: 'Actions', value: 'actions', sortable: false, align: 'end' }
      ],

      statusOptions: [
        { text: 'Upcoming', value: 'upcoming' },
        { text: 'Past', value: 'past' }
      ],

      form: {
        id: null,
        category_id: null,
        government_exam_id: null,
        exam_date: null,
        translations: {
          en: { note: '' },
          si: { note: '' },
          ta: { note: '' }
        }
      },

      rules: {
        required: (value) => {
          return (
            value !== null &&
            value !== undefined &&
            value !== ''
          ) || 'This field is required'
        }
      },

      snackbar: {
        show: false,
        message: '',
        color: 'success'
      }
    }
  },

  computed: {
    stats () {
      const total = this.upcomingExams.length
      const upcoming = this.upcomingExams.filter(
        e => this.getStatus(e) === 'Upcoming'
      ).length

      return [
        { label: 'Scheduled exams', value: total, icon: 'mdi-calendar-month-outline', cls: 'blue' },
        { label: 'Upcoming', value: upcoming, icon: 'mdi-calendar-clock-outline', cls: 'green' },
        { label: 'Past', value: total - upcoming, icon: 'mdi-calendar-check-outline', cls: 'grey' }
      ]
    }
  },

  mounted () {
    this.loadCategories()
  },

  methods: {
    // Notifications
    notify (message, color = 'success') {
      this.snackbar.message = message
      this.snackbar.color = color
      this.snackbar.show = true
    },

    clearFilters () {
      this.filterCategory = null
      this.filterStatus = null
      this.loadUpcomingExams()
    },

    englishNote (item) {
      if (Array.isArray(item.translations)) {
        const en = item.translations.find(t => t.locale === 'en')
        if (en && en.note) {
          return en.note
        }
      }
      return item.note || ''
    },

    customFilter (value, search, item) {
      const q = String(search || '').toLowerCase().trim()
      if (!q) {
        return true
      }
      return [
        item.exam && item.exam.name,
        item.exam && item.exam.slug,
        item.category && item.category.name,
        this.formatDate(item.exam_date),
        this.englishNote(item)
      ].some(v => String(v || '').toLowerCase().includes(q))
    },

    // Load Categories
    async loadCategories () {
      try {
        const response = await this.$axios.get(
          '/admin/government-exam-categories'
        )

        const result = response.data.data

        this.categories = Array.isArray(result)
          ? result
          : (result && Array.isArray(result.data) ? result.data : [])

        await this.loadUpcomingExams()
      } catch (error) {
        console.error('Load categories error:', error)

        this.notify(
          error.response?.data?.message ||
          'Failed to load exam categories',
          'error'
        )
      }
    },

    // Load Upcoming Exam Schedules
    async loadUpcomingExams () {
      this.loading = true

      try {
        const params = {}

        if (this.filterCategory) {
          params.category_id = this.filterCategory
        }

        if (this.filterStatus) {
          params.status = this.filterStatus
        }

        const response = await this.$axios.get(
          '/admin/upcoming-exams',
          { params }
        )

        const result = response.data.data

        this.upcomingExams = Array.isArray(result)
          ? result
          : (result && Array.isArray(result.data) ? result.data : [])
      } catch (error) {
        console.error('Load upcoming exams error:', error)

        this.notify(
          error.response?.data?.message ||
          'Failed to load upcoming exam schedules',
          'error'
        )
      } finally {
        this.loading = false
      }
    },

    // Load Registered Exams by Category
    async loadAvailableExams (categoryId) {
      this.availableExams = []

      if (!categoryId) {
        return
      }

      this.loadingAvailableExams = true

      try {
        const response = await this.$axios.get(
          '/admin/government-exams',
          {
            params: {
              category_id: categoryId,
              is_active: 1
            }
          }
        )

        const result = response.data.data

        this.availableExams = Array.isArray(result)
          ? result
          : (result && Array.isArray(result.data) ? result.data : [])
      } catch (error) {
        console.error('Load available exams error:', error)

        this.notify(
          error.response?.data?.message ||
          'Failed to load registered exams',
          'error'
        )
      } finally {
        this.loadingAvailableExams = false
      }
    },

    // Category Changed
    async onCategoryChanged (categoryId) {
      // Clear previously selected government exam.
      this.form.government_exam_id = null

      // Clear previously loaded exams.
      this.availableExams = []

      // Clear search input.
      this.examSearch = ''

      if (!categoryId) {
        return
      }

      // Load exams belonging to the newly selected category.
      await this.loadAvailableExams(categoryId)
    },

    // Create Dialog
    openCreateDialog () {
      this.resetForm()
      this.isEdit = false
      this.dialog = true
    },

    // Edit Schedule
    async editUpcomingExam (item) {
      // Reset first because resetForm sets isEdit to false.
      this.resetForm()

      // Set edit mode AFTER resetForm.
      this.isEdit = true

      this.form.id = item.id

      this.form.category_id = item.category
        ? item.category.id
        : (
          item.exam && item.exam.category
            ? item.exam.category.id
            : null
        )

      this.form.government_exam_id = item.government_exam_id
      this.form.exam_date = this.normalizeDate(item.exam_date)

      // Load multilingual notes
      this.form.translations = {
        en: { note: '' },
        si: { note: '' },
        ta: { note: '' }
      }

      if (Array.isArray(item.translations)) {
        item.translations.forEach((translation) => {
          if (this.form.translations[translation.locale]) {
            this.form.translations[translation.locale].note =
              translation.note || ''
          }
        })
      }

      // Backward compatibility for old records
      if (!item.translations || !item.translations.length) {
        this.form.translations.en.note = item.note || ''
      }

      this.noteTab = 0

      // Load exams belonging to the selected category.
      if (this.form.category_id) {
        await this.loadAvailableExams(this.form.category_id)

        // Ensure the currently selected exam exists in the dropdown.
        const exists = this.availableExams.some(
          exam => Number(exam.id) === Number(this.form.government_exam_id)
        )

        if (!exists) {
          this.form.government_exam_id = null
        }
      }

      this.dialog = true

      this.$nextTick(() => {
        if (this.$refs.scheduleForm) {
          this.$refs.scheduleForm.resetValidation()
        }
      })
    },

    // Date Helpers
    normalizeDate (date) {
      if (!date) {
        return null
      }

      return String(date).substring(0, 10)
    },

    formatDate (date) {
      if (!date) {
        return '—'
      }

      const normalized = this.normalizeDate(date)
      const parts = normalized.split('-')

      if (parts.length !== 3) {
        return normalized
      }

      return `${parts[2]}/${parts[1]}/${parts[0]}`
    },

    /** Month (e.g. "MAR") and day number for the calendar tile. */
    dateParts (date) {
      const normalized = this.normalizeDate(date)
      const parts = normalized ? normalized.split('-') : []

      if (parts.length !== 3) {
        return { month: '', day: '–' }
      }

      const months = [
        'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
        'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'
      ]

      return {
        month: months[Number(parts[1]) - 1] || '',
        day: String(Number(parts[2]))
      }
    },

    /** Whole days from today to the exam date (negative = in the past). */
    daysFromToday (item) {
      const normalized = this.normalizeDate(item.exam_date)
      const parts = normalized ? normalized.split('-').map(Number) : []

      if (parts.length !== 3 || parts.some(isNaN)) {
        return null
      }

      const now = new Date()
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const target = new Date(parts[0], parts[1] - 1, parts[2])

      return Math.round((target - today) / 86400000)
    },

    relativeDate (item) {
      const days = this.daysFromToday(item)

      if (days === null) { return '' }
      if (days === 0) { return 'Today' }
      if (days === 1) { return 'Tomorrow' }
      if (days === -1) { return 'Yesterday' }

      return days > 0
        ? `In ${days} days`
        : `${Math.abs(days)} days ago`
    },

    isSoon (item) {
      const days = this.daysFromToday(item)
      return days !== null && days >= 0 && days <= 7
    },

    // Status Helpers
    getStatus (item) {
      const examDate = this.normalizeDate(item.exam_date)
      const today = this.getTodayDate()

      return examDate >= today ? 'Upcoming' : 'Past'
    },

    getTodayDate () {
      const now = new Date()
      const year = now.getFullYear()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')

      return `${year}-${month}-${day}`
    },

    // Close Dialog
    closeDialog () {
      this.dialog = false
      this.dateMenu = false
      this.resetForm()
    },

    // Reset Form
    resetForm () {
      this.form = {
        id: null,
        category_id: null,
        government_exam_id: null,
        exam_date: null,
        translations: {
          en: { note: '' },
          si: { note: '' },
          ta: { note: '' }
        }
      }

      this.noteTab = 0
      this.availableExams = []
      this.isEdit = false

      this.categorySearch = ''
      this.examSearch = ''

      if (this.$refs.scheduleForm) {
        this.$refs.scheduleForm.resetValidation()
      }
    },

    // Save / Update Schedule
    async saveUpcomingExam () {
      if (!this.$refs.scheduleForm.validate()) {
        return
      }

      // Validate required selections
      if (!this.form.category_id) {
        this.notify('Please select an exam category', 'error')
        return
      }

      if (!this.form.government_exam_id) {
        this.notify('Please select a government exam', 'error')
        return
      }

      if (!this.form.exam_date) {
        this.notify('Please select the exam date', 'error')
        return
      }

      this.saving = true

      try {
        const payload = {
          category_id: this.form.category_id,
          government_exam_id: this.form.government_exam_id,
          exam_date: this.form.exam_date,
          translations: {
            en: {
              note: this.form.translations.en.note.trim() || null
            },
            si: {
              note: this.form.translations.si.note.trim() || null
            },
            ta: {
              note: this.form.translations.ta.note.trim() || null
            }
          }
        }

        if (this.isEdit) {
          if (!this.form.id) {
            throw new Error('Missing upcoming exam ID')
          }

          await this.$axios.put(
            `/admin/upcoming-exams/${this.form.id}`,
            payload
          )

          this.notify('Exam schedule updated successfully')
        } else {
          await this.$axios.post(
            '/admin/upcoming-exams',
            payload
          )

          this.notify('Upcoming exam schedule created successfully')
        }

        this.closeDialog()
        await this.loadUpcomingExams()
      } catch (error) {
        console.error('Save upcoming exam error:', error)

        const errors = error.response?.data?.errors

        const message = errors
          ? Object.values(errors).flat().join('\n')
          : (
            error.response?.data?.message ||
            error.message ||
            'Failed to save exam schedule'
          )

        this.notify(message, 'error')
      } finally {
        this.saving = false
      }
    },

    // Delete Confirmation
    confirmDelete (item) {
      this.selectedExam = item
      this.deleteDialog = true
    },

    // Delete Schedule
    async deleteUpcomingExam () {
      if (!this.selectedExam) {
        return
      }

      this.deleting = true

      try {
        await this.$axios.delete(
          `/admin/upcoming-exams/${this.selectedExam.id}`
        )

        this.notify('Exam schedule deleted successfully')

        this.deleteDialog = false
        this.selectedExam = null

        await this.loadUpcomingExams()
      } catch (error) {
        console.error('Delete upcoming exam error:', error)

        this.notify(
          error.response?.data?.message ||
          'Failed to delete exam schedule',
          'error'
        )
      } finally {
        this.deleting = false
      }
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
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 26px;
  margin: 0;
}
.page-subtitle {
  color: #94A3B8;
  font-size: 14px;
  line-height: 1.5;
  max-width: 600px;
  margin: 6px 0 0;
}
.muted { color: #64748B; font-size: 13px; }

/* ---------- Buttons ---------- */
.create-btn {
  background: linear-gradient(90deg, #22D3EE, #6366F1) !important;
  color: #0B1120 !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  box-shadow: none !important;
}
.save-btn {
  background: linear-gradient(90deg, #22D3EE, #6366F1) !important;
  color: #0B1120 !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.cancel-btn { color: #94A3B8 !important; text-transform: none; letter-spacing: 0; }
.danger-btn {
  background: #EF4444 !important;
  color: #fff !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.icon-btn.edit   { color: #FBBF24 !important; }
.icon-btn.delete { color: #F87171 !important; }
.icon-btn:hover  { background: rgba(255, 255, 255, 0.06); }
.icon-btn:focus-visible { outline: 2px solid #22D3EE; outline-offset: 2px; }

/* ---------- Stats ---------- */
.stat-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  background: rgba(17, 25, 45, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.14);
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
.stat-icon.blue  { background: rgba(59, 130, 246, 0.14); color: #60A5FA; }
.stat-icon.green { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.stat-icon.grey  { background: rgba(148, 163, 184, 0.14); color: #94A3B8; }
.stat-icon .v-icon { color: inherit !important; }
.stat-value {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.1;
}
.stat-label { color: #94A3B8; font-size: 12.5px; margin-top: 2px; }

/* ---------- Panel / toolbar ---------- */
.panel-card {
  background: rgba(17, 25, 45, 0.72) !important;
  border: 1px solid rgba(148, 163, 184, 0.14);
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
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
}
.toolbar-title {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 600;
  font-size: 15px;
}
.toolbar-right {
  display: flex;
  gap: 10px;
  flex: 1 1 600px;
  justify-content: flex-end;
  flex-wrap: wrap;
}
.filter-field { flex: 0 1 220px; min-width: 180px; }
.status-field { flex: 0 1 170px; min-width: 150px; }
.search-field { flex: 0 1 240px; min-width: 190px; }

/* ---------- Fields ---------- */
.dark-field ::v-deep .v-input__control .v-input__slot {
  background: rgba(255, 255, 255, 0.03) !important;
  border-radius: 8px;
}
.dark-field ::v-deep fieldset { border-color: rgba(148, 163, 184, 0.25) !important; }
.dark-field ::v-deep input,
.dark-field ::v-deep textarea,
.dark-field ::v-deep .v-select__selection { color: #F1F5F9 !important; }
.dark-field ::v-deep .v-label { color: #94A3B8 !important; }
.dark-field.v-input--is-focused ::v-deep fieldset { border-color: #22D3EE !important; }
.dark-field ::v-deep .v-icon { color: #64748B !important; }
.dark-field ::v-deep .v-counter { color: #94A3B8 !important; }
.dark-field.v-input--is-disabled ::v-deep .v-select__selection,
.dark-field.v-input--is-disabled ::v-deep input { color: #94A3B8 !important; }

::v-deep .v-menu__content .v-list { background: #0F1729 !important; }
::v-deep .v-menu__content .v-list-item__title { color: #E2E8F0 !important; }
::v-deep .v-menu__content .v-list-item--active { background: rgba(34, 211, 238, 0.12) !important; }
::v-deep .v-menu__content .v-list-item:hover { background: rgba(255, 255, 255, 0.05) !important; }
.menu-sub { color: #64748B; }

/* ---------- Table ---------- */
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
  padding-top: 12px !important;
  padding-bottom: 12px !important;
}
.dark-table ::v-deep tbody tr:hover { background: rgba(255, 255, 255, 0.03) !important; }
.dark-table ::v-deep .v-data-footer {
  color: #94A3B8 !important;
  border-top: 1px solid rgba(148, 163, 184, 0.12) !important;
}
.dark-table ::v-deep .v-data-footer .v-icon,
.dark-table ::v-deep .v-select__selection { color: #94A3B8 !important; }

.cell-name { color: #F1F5F9; font-weight: 600; font-size: 14.5px; line-height: 1.35; }
.cell-sub { color: #64748B; font-size: 12px; margin-top: 2px; }
.cell-sub.soon { color: #FBBF24; font-weight: 600; }

.cat-chip {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(34, 211, 238, 0.12);
  color: #22D3EE;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
}

.date-cell { display: flex; align-items: center; gap: 12px; min-width: 170px; }
.date-tile {
  flex: 0 0 auto;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 52px;
  border-radius: 10px;
  background: rgba(34, 211, 238, 0.1);
  border: 1px solid rgba(34, 211, 238, 0.25);
  color: #22D3EE;
  line-height: 1;
}
.date-tile.past {
  background: rgba(148, 163, 184, 0.08);
  border-color: rgba(148, 163, 184, 0.2);
  color: #94A3B8;
}
.date-month { font-size: 10.5px; font-weight: 700; letter-spacing: 0.5px; }
.date-day { font-size: 19px; font-weight: 700; margin-top: 3px; }

.note-text {
  color: #CBD5E1;
  max-width: 380px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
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
.status-pill.is-on   { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.status-pill.is-past { background: rgba(148, 163, 184, 0.14); color: #94A3B8; }

.actions-cell { display: inline-flex; gap: 2px; }

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 44px 16px;
  text-align: center;
}
.empty-title { color: #E2E8F0; font-weight: 600; font-size: 16px; margin-top: 10px; }
.empty-text { color: #64748B; font-size: 13.5px; margin-top: 4px; }

/* ---------- Dialogs ---------- */
.dialog-card {
  background: #0F1729 !important;
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 14px;
}
.dialog-title {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  padding: 20px 24px 8px !important;
}
.dialog-sub {
  color: #94A3B8;
  font-family: 'Roboto', sans-serif;
  font-weight: 400;
  font-size: 13.5px;
  margin-top: 4px;
}
.dialog-body { padding: 8px 24px !important; max-height: 68vh; }
.dialog-actions {
  border-top: 1px solid rgba(148, 163, 184, 0.1);
  padding: 12px 24px !important;
}

.form-section {
  padding: 14px 0 6px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.1);
  margin-bottom: 8px;
}
.form-section:last-child { border-bottom: 0; }
.section-title { color: #F1F5F9; font-size: 15px; font-weight: 600; margin: 0; }
.section-hint { color: #94A3B8; font-size: 13px; margin: 2px 0 14px; }

.lang-tabs ::v-deep .v-tabs-bar { background: transparent !important; }
.lang-tab {
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
  color: #94A3B8 !important;
}
.lang-tab.v-tab--active { color: #22D3EE !important; }
.transparent-items { background: transparent !important; }

.delete-text { color: #CBD5E1 !important; font-size: 14.5px; line-height: 1.6; }
.delete-text strong { color: #F1F5F9; }
</style>
