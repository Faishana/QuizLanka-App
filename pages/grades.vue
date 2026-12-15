<template>
  <div class="grades-page">
    <!-- =====================================================
         HEADER
    ====================================================== -->
    <div class="page-header">
      <div>
        <h1 class="page-title">
          Grades
        </h1>
        <p class="page-subtitle">
          Manage grade levels, MCQ time limits and question counts.
        </p>
      </div>

      <v-btn class="create-btn" @click="openCreateDialog">
        <v-icon left size="18">
          mdi-plus
        </v-icon>
        Add Grade
      </v-btn>
    </div>

    <!-- =====================================================
         SUMMARY
    ====================================================== -->
    <v-row class="summary-row">
      <v-col v-for="card in summaryCards" :key="card.label" cols="6" md="3">
        <div class="summary-card">
          <div class="summary-icon" :class="card.tone">
            <v-icon>{{ card.icon }}</v-icon>
          </div>
          <div>
            <div class="summary-label">
              {{ card.label }}
            </div>
            <div class="summary-value">
              {{ card.value }}
            </div>
          </div>
        </div>
      </v-col>
    </v-row>

    <v-card class="panel-card" flat>
      <!-- =====================================================
           CATEGORY TABS
      ====================================================== -->
      <v-tabs
        v-model="categoryTab"
        background-color="transparent"
        show-arrows
        class="category-tabs"
      >
        <v-tab v-for="tab in categoryTabs" :key="tab.key">
          {{ tab.label }}
          <span class="tab-count">{{ tab.count }}</span>
        </v-tab>
      </v-tabs>

      <!-- =====================================================
           FILTERS
      ====================================================== -->
      <div class="filter-bar">
        <v-text-field
          v-model="search"
          class="dark-field filter-search"
          prepend-inner-icon="mdi-magnify"
          label="Search grades"
          outlined
          dense
          clearable
          hide-details
        />

        <v-select
          v-model="statusFilter"
          class="dark-field filter-select"
          :items="statusOptions"
          item-text="text"
          item-value="value"
          label="Status"
          outlined
          dense
          clearable
          hide-details
        />

        <v-btn
          v-if="hasActiveFilters"
          text
          small
          class="clear-btn"
          @click="clearFilters"
        >
          Clear filters
        </v-btn>

        <v-spacer />

        <span class="result-count">
          {{ filteredGrades.length }} {{ filteredGrades.length === 1 ? 'grade' : 'grades' }}
        </span>

        <v-tooltip bottom>
          <template #activator="{ on }">
            <v-btn
              icon
              class="refresh-btn"
              :loading="loading"
              v-on="on"
              @click="loadGrades"
            >
              <v-icon>mdi-refresh</v-icon>
            </v-btn>
          </template>
          Refresh
        </v-tooltip>
      </div>

      <!-- =====================================================
           TABLE
      ====================================================== -->
      <v-data-table
        :headers="headers"
        :items="filteredGrades"
        :loading="loading"
        loading-text="Loading grades..."
        :items-per-page="20"
        :footer-props="{ 'items-per-page-options': [10, 20, 50, -1] }"
        class="dark-table"
      >
        <template #item.name="{ item }">
          <div class="grade-cell">
            <div class="grade-name">
              {{ item.name }}
            </div>
            <div v-if="translationLine(item)" class="grade-translations">
              {{ translationLine(item) }}
            </div>
          </div>
        </template>

        <template #item.category="{ item }">
          <span class="category-pill" :class="'category-pill--' + categoryTone(item.category)">
            {{ categoryLabel(item.category) }}
          </span>
        </template>

        <template #item.mcq_duration_minutes="{ item }">
          <span class="metric">
            <v-icon size="16" color="#38BDF8">mdi-clock-outline</v-icon>
            <strong>{{ item.mcq_duration_minutes }}</strong> min
          </span>
        </template>

        <template #item.mcq_question_count="{ item }">
          <span class="metric">
            <v-icon size="16" color="var(--ql-violet-text)">mdi-help-circle-outline</v-icon>
            <strong>{{ item.mcq_question_count }}</strong> questions
          </span>
        </template>

        <template #item.is_active="{ item }">
          <span class="status-pill" :class="item.is_active ? 'status-pill--active' : 'status-pill--inactive'">
            <span class="status-dot" />
            {{ item.is_active ? 'Active' : 'Inactive' }}
          </span>
        </template>

        <template #item.actions="{ item }">
          <div class="row-actions">
            <v-btn small class="subjects-btn" @click="viewSubjects(item)">
              <v-icon left size="16">
                mdi-book-open-page-variant-outline
              </v-icon>
              Subjects
            </v-btn>

            <v-tooltip bottom>
              <template #activator="{ on }">
                <v-btn icon small class="act-edit" v-on="on" @click="editGrade(item)">
                  <v-icon size="19">
                    mdi-pencil-outline
                  </v-icon>
                </v-btn>
              </template>
              Edit
            </v-tooltip>

            <v-tooltip bottom>
              <template #activator="{ on }">
                <v-btn icon small class="act-delete" v-on="on" @click="deleteGrade(item)">
                  <v-icon size="19">
                    mdi-delete-outline
                  </v-icon>
                </v-btn>
              </template>
              Delete
            </v-tooltip>
          </div>
        </template>

        <template #no-data>
          <div class="text-center pa-10 empty-text">
            <v-icon size="36" color="var(--ql-faint)">
              mdi-school-outline
            </v-icon>
            <div class="mt-2">
              {{ hasActiveFilters ? 'No grades match these filters.' : 'No grades found' }}
            </div>
            <v-btn
              v-if="hasActiveFilters"
              text
              small
              class="clear-btn mt-2"
              @click="clearFilters"
            >
              Clear filters
            </v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- =====================================================
         CREATE / EDIT DIALOG
    ====================================================== -->
    <v-dialog v-model="createDialog" max-width="680" scrollable>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          {{ form.id ? 'Edit Grade' : 'Create Grade' }}
        </v-card-title>

        <v-card-text class="dialog-body">
          <!-- Names -->
          <div class="form-section-title">
            Grade name
          </div>
          <div class="form-section-hint">
            Enter the name in all three languages.
          </div>

          <v-text-field
            v-model="form.translations.si.name"
            label="Sinhala"
            placeholder="උදා: 10 ශ්‍රේණිය"
            outlined
            dense
            hide-details
            class="dark-field mb-3"
          />

          <v-text-field
            v-model="form.translations.ta.name"
            label="Tamil"
            placeholder="உதாரணம்: தரம் 10"
            outlined
            dense
            hide-details
            class="dark-field mb-3"
          />

          <v-text-field
            v-model="form.translations.en.name"
            label="English"
            placeholder="Example: Grade 10"
            outlined
            dense
            hide-details
            class="dark-field"
          />

          <!-- Category + status -->
          <div class="form-section-title mt-6">
            Category and status
          </div>

          <v-row>
            <v-col cols="12" sm="7">
              <v-select
                v-model="form.category"
                :items="categoryOptions"
                item-text="text"
                item-value="value"
                label="Category"
                outlined
                dense
                hide-details
                class="dark-field"
              />
            </v-col>

            <v-col cols="12" sm="5" class="d-flex align-center">
              <v-switch
                v-model="form.is_active"
                :label="form.is_active ? 'Active' : 'Inactive'"
                color="var(--ql-accent)"
                inset
                hide-details
                class="dark-switch mt-0"
              />
            </v-col>
          </v-row>

          <!-- MCQ settings -->
          <template v-if="form.category !== 'gov'">
            <div class="form-section-title mt-6">
              MCQ quiz settings
            </div>

            <div class="form-section-hint">
              These apply to each quiz level of this grade.
            </div>

            <!-- Keep your existing MCQ time and question count fields here -->
            <v-row>
              <!-- Existing two v-text-field components -->
            </v-row>
          </template>

          <div v-else class="form-section-hint mt-6">
            Government Exam time limits are managed separately for each subject.
          </div>
          <v-row>
            <v-col cols="12" sm="6">
              <v-text-field
                v-model.number="form.mcq_duration_minutes"
                label="Time limit"
                type="number"
                min="1"
                max="300"
                suffix="minutes"
                outlined
                dense
                class="dark-field"
                hint="Between 1 and 300"
                persistent-hint
              />
            </v-col>

            <v-col cols="12" sm="6">
              <v-text-field
                v-model.number="form.mcq_question_count"
                label="Number of questions"
                type="number"
                min="1"
                max="200"
                outlined
                dense
                class="dark-field"
                hint="Between 1 and 200"
                persistent-hint
              />
            </v-col>
          </v-row>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />

          <v-btn text class="cancel-btn" @click="createDialog = false">
            Cancel
          </v-btn>

          <v-btn
            class="save-btn"
            :loading="saving"
            @click="saveGrade"
          >
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- =====================================================
         DELETE DIALOG
    ====================================================== -->
    <v-dialog v-model="deleteDialog" max-width="460">
      <v-card class="dialog-card">
        <v-card-title class="dialog-title dialog-title--danger">
          Delete grade
        </v-card-title>
        <v-card-text class="dialog-body">
          Are you sure you want to delete
          <strong class="delete-name">"{{ gradeToDelete ? gradeToDelete.name : '' }}"</strong>?
          <br><br>
          This can't be undone.
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" @click="deleteDialog = false">
            Cancel
          </v-btn>
          <v-btn class="delete-confirm-btn" :loading="deleting" @click="confirmDelete">
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snackbar.show" :color="snackbar.color" :timeout="3500" bottom>
      {{ snackbar.message }}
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
      deleting: false,
      createDialog: false,
      deleteDialog: false,
      gradeToDelete: null,

      grades: [],
      search: '',
      statusFilter: null,
      categoryTab: 0,

      snackbar: { show: false, message: '', color: 'success' },

      categoryOptions: [
        { text: 'Primary', value: 'primary' },
        { text: 'O/L', value: 'ol' },
        { text: 'A/L', value: 'al' },
        { text: 'Government Exam', value: 'gov' }
      ],

      statusOptions: [
        { text: 'Active', value: 'active' },
        { text: 'Inactive', value: 'inactive' }
      ],

      form: {
        id: null,
        translations: {
          si: { name: '' },
          ta: { name: '' },
          en: { name: '' }
        },
        category: '',
        sort_order: 0,
        mcq_duration_minutes: 45,
        mcq_question_count: 40,
        is_active: true
      },

      headers: [
        { text: 'ID', value: 'id', width: '70' },
        { text: 'Grade', value: 'name' },
        { text: 'Category', value: 'category', width: '170' },
        { text: 'MCQ time', value: 'mcq_duration_minutes', width: '130' },
        { text: 'Questions per quiz', value: 'mcq_question_count', width: '170' },
        { text: 'Status', value: 'is_active', width: '120' },
        { text: '', value: 'actions', sortable: false, align: 'end', width: '240' }
      ]
    }
  },

  computed: {
    // Tabs: All + the known categories + any other category the API returns
    categoryTabs () {
      const knownKeys = this.categoryOptions.map(option => option.value)
      const extraKeys = [...new Set(this.grades.map(grade => grade.category))]
        .filter(key => key && !knownKeys.includes(key))

      const tabs = [
        { key: 'all', label: 'All', value: null },
        ...this.categoryOptions.map(option => ({ key: option.value, label: option.text, value: option.value })),
        ...extraKeys.map(key => ({ key, label: this.categoryLabel(key), value: key }))
      ]

      return tabs.map(tab => ({
        ...tab,
        count: tab.value
          ? this.grades.filter(grade => grade.category === tab.value).length
          : this.grades.length
      }))
    },

    activeCategory () {
      const tab = this.categoryTabs[this.categoryTab]
      return tab ? tab.value : null
    },

    hasActiveFilters () {
      return !!((this.search && this.search.trim()) || this.statusFilter)
    },

    filteredGrades () {
      const term = (this.search || '').trim().toLowerCase()

      return this.grades.filter((grade) => {
        if (this.activeCategory && grade.category !== this.activeCategory) { return false }

        if (this.statusFilter === 'active' && !grade.is_active) { return false }
        if (this.statusFilter === 'inactive' && grade.is_active) { return false }

        if (term) {
          const haystack = [
            grade.name,
            this.translationOf(grade, 'si'),
            this.translationOf(grade, 'ta'),
            this.translationOf(grade, 'en'),
            this.categoryLabel(grade.category)
          ].join(' ').toLowerCase()

          if (!haystack.includes(term)) { return false }
        }

        return true
      })
    },

    summaryCards () {
      const total = this.grades.length
      const active = this.grades.filter(grade => grade.is_active).length
      const average = (field) => {
        const values = this.grades.map(grade => Number(grade[field])).filter(value => value > 0)
        return values.length
          ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
          : 0
      }
      const avgTime = average('mcq_duration_minutes')
      const avgQuestions = average('mcq_question_count')

      return [
        { label: 'Total grades', value: total, icon: 'mdi-school-outline', tone: 'cyan' },
        { label: 'Active grades', value: active, icon: 'mdi-check-circle-outline', tone: 'green' },
        { label: 'Avg. MCQ time', value: avgTime ? avgTime + ' min' : '-', icon: 'mdi-clock-outline', tone: 'amber' },
        { label: 'Avg. questions per quiz', value: avgQuestions || '-', icon: 'mdi-help-circle-outline', tone: 'purple' }
      ]
    }
  },

  async mounted () {
    await this.$nextTick()

    if (!this.$store.state.auth.token) {
      return
    }

    await this.loadGrades()
  },

  methods: {
    notify (message, color = 'success') {
      this.snackbar = { show: true, message, color }
    },

    /* ============================ BACKEND ============================ */

    async loadGrades () {
      try {
        this.loading = true

        const response = await this.$axios.get('/admin/grades')
        this.grades = response.data.data
      } catch (error) {
        console.error('Failed to load grades:', error)
        this.notify('Failed to load grades', 'error')
      } finally {
        this.loading = false
      }
    },

    viewSubjects (grade) {
      if (grade.category === 'gov') {
        this.$router.push({
          path: '/Government%20Exams/government-exam-subjects'
        })
      } else {
        this.$router.push({
          path: '/subjects',
          query: {
            grade: grade.id
          }
        })
      }
    },

    openCreateDialog () {
      this.form = {
        id: null,
        translations: {
          si: { name: '' },
          ta: { name: '' },
          en: { name: '' }
        },
        category: '',
        sort_order: 0,
        mcq_duration_minutes: 0,
        mcq_question_count: 40,
        is_active: true
      }

      this.createDialog = true
    },

    editGrade (grade) {
      this.form = {
        id: grade.id,

        translations: {
          si: {
            name: grade.translations?.si?.name || ''
          },
          ta: {
            name: grade.translations?.ta?.name || ''
          },
          en: {
            name: grade.translations?.en?.name || grade.name || ''
          }
        },

        category: grade.category,
        sort_order: grade.sort_order,
        mcq_duration_minutes: Number(grade.mcq_duration_minutes || 45),
        mcq_question_count: Number(grade.mcq_question_count || 40),
        is_active: !!grade.is_active
      }

      this.createDialog = true
    },

    manageSubjectTime (grade) {
      this.$router.push({
        path: '/Government%20Exams/government-exam-subjects',
        query: {
          grade_id: grade.id
        }
      })
    },

    async saveGrade () {
      const translations = this.form.translations
      const isGovernmentExam = this.form.category === 'gov'

      if (!translations.si.name.trim()) {
        this.notify('Sinhala grade name is required', 'error')
        return
      }

      if (!translations.ta.name.trim()) {
        this.notify('Tamil grade name is required', 'error')
        return
      }

      if (!translations.en.name.trim()) {
        this.notify('English grade name is required', 'error')
        return
      }

      if (!this.form.category) {
        this.notify('Category is required', 'error')
        return
      }

      // Validate MCQ settings only for school grades
      if (!isGovernmentExam) {
        if (
          !Number.isInteger(Number(this.form.mcq_duration_minutes)) ||
          Number(this.form.mcq_duration_minutes) < 1 ||
          Number(this.form.mcq_duration_minutes) > 300
        ) {
          this.notify('MCQ time must be between 1 and 300 minutes', 'error')
          return
        }

        if (
          !Number.isInteger(Number(this.form.mcq_question_count)) ||
          Number(this.form.mcq_question_count) < 1 ||
          Number(this.form.mcq_question_count) > 200
        ) {
          this.notify('Question count must be between 1 and 200', 'error')
          return
        }
      }

      this.saving = true

      try {
        const payload = {
          translations: {
            si: {
              name: translations.si.name.trim()
            },
            ta: {
              name: translations.ta.name.trim()
            },
            en: {
              name: translations.en.name.trim()
            }
          },

          category: this.form.category,
          sort_order: this.form.sort_order,
          is_active: this.form.is_active
        }

        // Add MCQ settings only for school grades
        if (!isGovernmentExam) {
          payload.mcq_duration_minutes = Number(this.form.mcq_duration_minutes)
          payload.mcq_question_count = Number(this.form.mcq_question_count)
        }

        if (this.form.id) {
          await this.$axios.put(
            `/admin/grades/${this.form.id}`,
            payload
          )

          this.notify('Grade updated successfully')
        } else {
          await this.$axios.post(
            '/admin/grades',
            payload
          )

          this.notify('Grade created successfully')
        }

        this.createDialog = false
        await this.loadGrades()
      } catch (error) {
        console.error('Failed to save grade:', error)

        if (error.response?.data?.errors) {
          const errors = error.response.data.errors
          const firstError = Object.values(errors)[0]
          this.notify(firstError[0], 'error')
        } else if (error.response?.data?.message) {
          this.notify(error.response.data.message, 'error')
        } else {
          this.notify('Failed to save grade', 'error')
        }
      } finally {
        this.saving = false
      }
    },

    deleteGrade (grade) {
      this.gradeToDelete = grade
      this.deleteDialog = true
    },

    async confirmDelete () {
      if (!this.gradeToDelete) { return }

      this.deleting = true

      try {
        await this.$axios.delete(`/admin/grades/${this.gradeToDelete.id}`)
        this.notify('Grade deleted successfully')

        this.deleteDialog = false
        this.gradeToDelete = null
        await this.loadGrades()
      } catch (error) {
        console.error('Failed to delete grade:', error)

        if (error.response?.data?.message) {
          this.notify(error.response.data.message, 'error')
        } else {
          this.notify('Failed to delete grade', 'error')
        }
      } finally {
        this.deleting = false
      }
    },

    /* ============================ UI HELPERS ============================ */

    clearFilters () {
      this.search = ''
      this.statusFilter = null
    },

    categoryLabel (value) {
      const option = this.categoryOptions.find(item => item.value === value)
      if (option) { return option.text }
      if (!value) { return '-' }
      return String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },

    categoryTone (value) {
      switch (value) {
        case 'primary': return 'sky'
        case 'ol': return 'violet'
        case 'al': return 'amber'
        case 'gov': return 'green'
        default: return 'neutral'
      }
    },

    translationOf (grade, lang) {
      return (grade.translations && grade.translations[lang] && grade.translations[lang].name) || ''
    },

    // "සිංහල name · தமிழ் name" shown under the main name
    translationLine (grade) {
      return [this.translationOf(grade, 'si'), this.translationOf(grade, 'ta')]
        .filter(Boolean)
        .join('  ·  ')
    }
  }
}
</script>

<style scoped>
/* =========================================================
   PAGE
========================================================= */
.page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
}
.page-title {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 24px;
  margin: 0;
}
.page-subtitle { color: var(--ql-muted); font-size: 13.5px; margin: 4px 0 0; }

.create-btn {
  background: linear-gradient(90deg, var(--ql-grad-a), var(--ql-grad-b)) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  text-transform: none;
  box-shadow: none !important;
}

/* =========================================================
   SUMMARY
========================================================= */
.summary-row { margin-bottom: 8px; }
.summary-card {
  box-shadow: var(--ql-shadow);
  min-height: 84px;
  padding: 16px;
  border-radius: 14px;
  background: var(--ql-surface);
  border: 1px solid var(--ql-border);
  display: flex;
  align-items: center;
  gap: 13px;
}
.summary-icon {
  width: 44px;
  height: 44px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.summary-icon.cyan { background: var(--ql-accent-soft); color: var(--ql-accent); }
.summary-icon.green { background: var(--ql-green-soft); color: var(--ql-green-text); }
.summary-icon.amber { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.summary-icon.purple { background: var(--ql-violet-soft); color: var(--ql-violet-text); }
.summary-label { color: var(--ql-muted); font-size: 11.5px; font-weight: 600; margin-bottom: 3px; }
.summary-value { color: var(--ql-text); font-size: 22px; font-weight: 700; font-family: 'Sora', 'Poppins', sans-serif; }

/* =========================================================
   PANEL + TABS + FILTERS
========================================================= */
.panel-card {
  box-shadow: var(--ql-shadow) !important;
  background: var(--ql-surface) !important;
  border: 1px solid var(--ql-border);
  border-radius: 14px;
  overflow: hidden;
}

.category-tabs { border-bottom: 1px solid var(--ql-border); padding: 0 12px; }
.category-tabs ::v-deep .v-tab {
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
  font-size: 14px;
  color: var(--ql-muted) !important;
}
.category-tabs ::v-deep .v-tab--active { color: var(--ql-accent) !important; }
.category-tabs ::v-deep .v-tabs-slider { background: var(--ql-accent); }
.tab-count {
  margin-left: 8px;
  padding: 1px 8px;
  border-radius: 10px;
  background: var(--ql-neutral-soft);
  font-size: 12px;
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--ql-row-line);
}
.filter-search { flex: 1 1 240px; max-width: 320px; }
.filter-select { flex: 0 1 160px; min-width: 130px; }
.clear-btn { color: var(--ql-accent) !important; text-transform: none; font-weight: 600; }
.refresh-btn { color: var(--ql-accent) !important; }
.result-count { color: var(--ql-muted); font-size: 12.5px; font-weight: 600; white-space: nowrap; }

/* =========================================================
   FIELDS
========================================================= */
.dark-field ::v-deep .v-input__control .v-input__slot {
  background: var(--ql-field-bg) !important;
  border-radius: 8px;
}
.dark-field ::v-deep fieldset { border-color: var(--ql-border-strong) !important; }
.dark-field ::v-deep input,
.dark-field ::v-deep .v-select__selection { color: var(--ql-text) !important; }
.dark-field ::v-deep .v-label,
.dark-field ::v-deep .v-text-field__suffix { color: var(--ql-muted) !important; }
.dark-field.v-input--is-focused ::v-deep fieldset { border-color: var(--ql-accent) !important; }
.dark-field ::v-deep .v-icon { color: var(--ql-faint) !important; }
.dark-field ::v-deep .v-messages { color: var(--ql-faint) !important; }
.dark-switch ::v-deep label { color: var(--ql-text-2) !important; }

/* =========================================================
   TABLE
========================================================= */
.dark-table { background: transparent !important; }
.dark-table ::v-deep table { background: transparent; }
.dark-table ::v-deep th {
  background: var(--ql-subtle) !important;
  color: var(--ql-muted) !important;
  font-size: 12px !important;
  font-weight: 600 !important;
  border-bottom: 1px solid var(--ql-border) !important;
  white-space: nowrap;
}
.dark-table ::v-deep td {
  color: var(--ql-text-2) !important;
  border-bottom: 1px solid var(--ql-row-line) !important;
  font-size: 13.5px;
  padding-top: 12px !important;
  padding-bottom: 12px !important;
}
.dark-table ::v-deep td:first-child { color: var(--ql-faint) !important; font-weight: 600; }
.dark-table ::v-deep tbody tr:hover { background: var(--ql-hover) !important; }
.dark-table ::v-deep .v-data-footer {
  color: var(--ql-muted) !important;
  border-top: 1px solid var(--ql-border) !important;
}
.dark-table ::v-deep .v-data-footer__select .v-select__selection,
.dark-table ::v-deep .v-data-footer__icons-before .v-icon,
.dark-table ::v-deep .v-data-footer__icons-after .v-icon { color: var(--ql-muted) !important; }

.grade-name { color: var(--ql-text); font-size: 14.5px; font-weight: 700; }
.grade-translations { color: var(--ql-faint); font-size: 12px; margin-top: 2px; }

.category-pill {
  display: inline-block;
  padding: 3px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}
.category-pill--sky { background: var(--ql-sky-soft); color: var(--ql-sky); }
.category-pill--violet { background: var(--ql-violet-soft); color: var(--ql-violet-text); }
.category-pill--amber { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.category-pill--green { background: var(--ql-green-soft); color: var(--ql-green-text); }
.category-pill--neutral { background: var(--ql-neutral-soft); color: var(--ql-text-2); }

.metric { display: inline-flex; align-items: center; gap: 6px; color: var(--ql-muted); white-space: nowrap; }
.metric strong { color: var(--ql-text); font-size: 14px; }

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.status-pill--active { background: var(--ql-green-soft); color: var(--ql-green-text); }
.status-pill--inactive { background: var(--ql-neutral-soft); color: var(--ql-muted); }

.row-actions { display: flex; align-items: center; justify-content: flex-end; gap: 4px; white-space: nowrap; }
.subjects-btn {
  background: var(--ql-accent-soft) !important;
  color: var(--ql-accent) !important;
  text-transform: none;
  font-weight: 600;
  box-shadow: none !important;
  margin-right: 6px;
}
.act-edit { color: var(--ql-amber-text) !important; }
.act-delete { color: var(--ql-red) !important; }
.empty-text { color: var(--ql-faint); }

/* =========================================================
   DIALOGS
========================================================= */
.dialog-card { background: var(--ql-surface-solid) !important; border: 1px solid var(--ql-border); }
.dialog-title { color: var(--ql-text); font-family: 'Sora', 'Poppins', sans-serif; font-weight: 700; }
.dialog-title--danger { color: var(--ql-red); }
.dialog-body { color: var(--ql-text-2); padding-top: 8px !important; }
.delete-name { color: var(--ql-text); }

.form-section-title { color: var(--ql-text-2); font-size: 14px; font-weight: 700; margin-bottom: 4px; }
.form-section-hint { color: var(--ql-faint); font-size: 12.5px; margin-bottom: 12px; }

.dialog-actions { border-top: 1px solid var(--ql-row-line); padding-top: 12px; }
.cancel-btn { color: var(--ql-muted) !important; text-transform: none; }
.save-btn {
  background: linear-gradient(90deg, var(--ql-grad-a), var(--ql-grad-b)) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  text-transform: none;
}
.delete-confirm-btn { background: var(--ql-red) !important; color: var(--ql-on-accent) !important; font-weight: 700; text-transform: none; }

/* =========================================================
   RESPONSIVE
========================================================= */
@media (max-width: 960px) {
  .filter-search { max-width: none; flex-basis: 100%; }
  .result-count { display: none; }
}
</style>
