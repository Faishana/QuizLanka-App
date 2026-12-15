<template>
  <div>
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <v-btn
        icon
        class="back-btn mr-3"
        aria-label="Go back"
        @click="$router.back()"
      >
        <v-icon>mdi-arrow-left</v-icon>
      </v-btn>

      <div>
        <h1 class="page-title">
          Lessons
        </h1>
        <p class="page-subtitle">
          Choose a grade and subject, then add and organise its lessons under each school term.
        </p>
      </div>
    </div>

    <!-- ============ SELECTION ============ -->
    <v-card class="panel-card mb-5" flat>
      <v-card-text class="pa-5">
        <div class="section-label mb-3">
          What do you want to manage?
        </div>

        <v-row dense>
          <!-- Grade -->
          <v-col cols="12" :md="isAlGrade ? 4 : 6">
            <v-select
              v-model="gradeId"
              :items="filteredGrades"
              item-text="name"
              item-value="id"
              label="Grade"
              placeholder="Choose a grade"
              prepend-inner-icon="mdi-school-outline"
              outlined
              clearable
              hide-details
              class="dark-field"
              :loading="gradesLoading"
              @change="onGradeChange"
            />
          </v-col>

          <!-- A/L Stream (only for A/L grades) -->
          <v-col v-if="isAlGrade" cols="12" md="4">
            <v-select
              v-model="alStream"
              :items="alStreams"
              item-text="name"
              item-value="value"
              label="A/L stream"
              placeholder="Choose a stream"
              prepend-inner-icon="mdi-transit-connection-variant"
              outlined
              clearable
              hide-details
              class="dark-field"
              @change="onStreamChange"
            />
          </v-col>

          <!-- Subject -->
          <v-col cols="12" :md="isAlGrade ? 4 : 6">
            <v-select
              v-model="subjectId"
              :items="gradeSubjects"
              item-text="name"
              item-value="id"
              label="Subject"
              :placeholder="subjectPlaceholder"
              prepend-inner-icon="mdi-book-open-variant"
              outlined
              clearable
              hide-details
              class="dark-field"
              :disabled="!gradeId || (isAlGrade && !alStream)"
              :loading="subjectsLoading"
              @change="onSubjectChange"
            />
          </v-col>
        </v-row>

        <div v-if="hint" class="select-hint mt-3">
          <v-icon size="16" class="mr-1">
            mdi-information-outline
          </v-icon>
          {{ hint }}
        </div>
      </v-card-text>
    </v-card>

    <!-- ============ LESSONS PANEL ============ -->
    <v-card class="panel-card" flat>
      <!-- Context bar -->
      <div class="context-bar">
        <div class="context-main">
          <div class="context-title">
            <template v-if="grade && subject">
              {{ subject.name }}
            </template>
            <template v-else>
              Lessons
            </template>
          </div>

          <div v-if="grade && subject" class="context-meta">
            <span class="meta-chip">
              <v-icon size="14">mdi-school-outline</v-icon>
              {{ grade.name }}
            </span>
            <span v-if="isAlGrade && selectedStreamName" class="meta-chip">
              <v-icon size="14">mdi-transit-connection-variant</v-icon>
              {{ selectedStreamName }}
            </span>
          </div>
          <div v-else class="context-meta muted">
            Lessons appear here once you pick a grade and subject.
          </div>
        </div>

        <v-btn
          class="create-btn"
          :disabled="!grade || !subject"
          @click="openCreateDialog"
        >
          <v-icon left size="18">
            mdi-plus
          </v-icon>
          Add lesson
        </v-btn>
      </div>

      <!-- Term Tabs -->
      <v-tabs
        v-model="activeTab"
        background-color="transparent"
        color="var(--ql-accent)"
        show-arrows
        class="term-tabs px-2"
        @change="onTermChange"
      >
        <v-tab
          v-for="term in terms"
          :key="term.id"
          class="term-tab"
        >
          {{ term.name }}
          <span class="tab-count">{{ termCounts[term.id] || 0 }}</span>
        </v-tab>
      </v-tabs>

      <v-divider class="divider" />

      <v-card-text class="pa-5">
        <div v-if="selectedTerm && grade && subject" class="term-head mb-4">
          <div>
            <h2 class="term-title">
              {{ selectedTerm.name }}
            </h2>
            <div class="muted">
              {{ selectedTerm.description || 'Lessons assigned to this term' }}
            </div>
          </div>

          <v-btn
            small
            text
            class="refresh-btn"
            :loading="loading"
            @click="loadLessons"
          >
            <v-icon left small>
              mdi-refresh
            </v-icon>
            Refresh
          </v-btn>
        </div>

        <!-- Loading skeletons -->
        <div v-if="loading">
          <v-skeleton-loader
            v-for="n in 3"
            :key="n"
            type="list-item-two-line"
            class="skeleton mb-3"
          />
        </div>

        <!-- Lessons list -->
        <div v-else-if="lessons.length" class="lesson-list">
          <div
            v-for="(lesson, index) in lessons"
            :key="lesson.id"
            class="lesson-card"
          >
            <div class="lesson-number" :title="`Lesson ${index + 1}`">
              {{ index + 1 }}
            </div>

            <div class="lesson-body">
              <div class="lesson-title">
                {{ lesson.title }}
              </div>
              <div class="lesson-desc" :class="{ 'is-empty': !lesson.description }">
                {{ lesson.description || 'No description added' }}
              </div>

              <div class="lesson-meta">
                <span class="status-pill" :class="lesson.is_active ? 'is-on' : 'is-off'">
                  <span class="status-dot" />
                  {{ lesson.is_active ? 'Active' : 'Inactive' }}
                </span>

                <span
                  v-for="term in (lesson.exam_terms || [])"
                  :key="term.id"
                  class="meta-chip"
                >
                  {{ term.name }}
                </span>

                <span class="lang-group">
                  <v-tooltip
                    v-for="loc in languages"
                    :key="'lang-' + loc.code"
                    top
                  >
                    <template #activator="{ on, attrs }">
                      <span
                        class="lang-badge"
                        :class="{ done: hasTranslation(lesson, loc.code) }"
                        v-bind="attrs"
                        v-on="on"
                      >
                        {{ loc.code.toUpperCase() }}
                      </span>
                    </template>
                    <span>
                      {{ loc.name }}:
                      {{ hasTranslation(lesson, loc.code) ? 'added' : 'missing' }}
                    </span>
                  </v-tooltip>
                </span>
              </div>
            </div>

            <div class="lesson-actions">
              <v-tooltip top>
                <template #activator="{ on, attrs }">
                  <v-btn
                    icon
                    small
                    class="icon-btn edit"
                    aria-label="Edit lesson"
                    v-bind="attrs"
                    v-on="on"
                    @click="editLesson(lesson)"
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
                    aria-label="Delete lesson"
                    v-bind="attrs"
                    v-on="on"
                    @click="askDelete(lesson)"
                  >
                    <v-icon size="18">
                      mdi-trash-can-outline
                    </v-icon>
                  </v-btn>
                </template>
                <span>Delete</span>
              </v-tooltip>
            </div>
          </div>
        </div>

        <!-- Empty states -->
        <div v-else class="empty-state">
          <v-icon size="48" color="var(--ql-faint)">
            {{ grade && subject ? 'mdi-book-open-page-variant-outline' : 'mdi-cursor-default-click-outline' }}
          </v-icon>

          <template v-if="!grade || !subject">
            <div class="empty-title">
              Pick a grade and subject
            </div>
            <div class="empty-text">
              {{ hint || 'Use the selectors above to start managing lessons.' }}
            </div>
          </template>

          <template v-else>
            <div class="empty-title">
              No lessons in {{ selectedTerm ? selectedTerm.name : 'this term' }} yet
            </div>
            <div class="empty-text">
              Add the first lesson for {{ subject.name }}.
            </div>
            <v-btn class="create-btn mt-4" @click="openCreateDialog">
              <v-icon left size="18">
                mdi-plus
              </v-icon>
              Add first lesson
            </v-btn>
          </template>
        </div>
      </v-card-text>
    </v-card>

    <!-- ============ CREATE / EDIT DIALOG ============ -->
    <v-dialog
      v-model="dialog"
      max-width="720"
      persistent
      scrollable
    >
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <div>
            {{ isEdit ? 'Edit lesson' : 'Add lesson' }}
            <div class="dialog-sub">
              <span v-if="grade">{{ grade.name }}</span>
              <span v-if="isAlGrade && selectedStreamName"> · {{ selectedStreamName }}</span>
              <span v-if="subject"> · {{ subject.name }}</span>
            </div>
          </div>

          <v-spacer />

          <v-btn icon small aria-label="Close" :disabled="saving" @click="closeDialog">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="dialog-body">
          <v-form ref="lessonForm">
            <!-- Language details -->
            <section class="form-section">
              <h3 class="section-title">
                Lesson details
              </h3>
              <p class="section-hint">
                English is required. Add Sinhala and Tamil so every student sees the lesson in their language.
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
                  <v-icon v-if="form.translations.si.title" size="14" color="var(--ql-green-text)" class="ml-1">
                    mdi-check-circle
                  </v-icon>
                </v-tab>
                <v-tab class="lang-tab">
                  தமிழ்
                  <v-icon v-if="form.translations.ta.title" size="14" color="var(--ql-green-text)" class="ml-1">
                    mdi-check-circle
                  </v-icon>
                </v-tab>
              </v-tabs>

              <v-tabs-items v-model="languageTab" class="transparent-items">
                <!-- English -->
                <v-tab-item>
                  <v-text-field
                    v-model="form.translations.en.title"
                    label="Lesson title (English)"
                    placeholder="Enter lesson title in English"
                    outlined
                    dense
                    class="dark-field mt-1"
                    :rules="[
                      v => !!(v && v.trim()) || 'English lesson title is required'
                    ]"
                  />

                  <v-textarea
                    v-model="form.translations.en.description"
                    label="Description (English)"
                    placeholder="Enter lesson description in English"
                    outlined
                    dense
                    rows="3"
                    class="dark-field"
                  />
                </v-tab-item>

                <!-- Sinhala -->
                <v-tab-item>
                  <v-text-field
                    v-model="form.translations.si.title"
                    label="පාඩමේ නම (සිංහල)"
                    placeholder="පාඩමේ නම ඇතුළත් කරන්න"
                    outlined
                    dense
                    class="dark-field mt-1"
                  />

                  <v-textarea
                    v-model="form.translations.si.description"
                    label="විස්තරය (සිංහල)"
                    placeholder="පාඩමේ විස්තරය ඇතුළත් කරන්න"
                    outlined
                    dense
                    rows="3"
                    class="dark-field"
                  />
                </v-tab-item>

                <!-- Tamil -->
                <v-tab-item>
                  <v-text-field
                    v-model="form.translations.ta.title"
                    label="பாடத்தின் தலைப்பு (தமிழ்)"
                    placeholder="பாடத்தின் தலைப்பை உள்ளிடவும்"
                    outlined
                    dense
                    class="dark-field mt-1"
                  />

                  <v-textarea
                    v-model="form.translations.ta.description"
                    label="விளக்கம் (தமிழ்)"
                    placeholder="பாடத்தின் விளக்கத்தை உள்ளிடவும்"
                    outlined
                    dense
                    rows="3"
                    class="dark-field"
                  />
                </v-tab-item>
              </v-tabs-items>
            </section>

            <!-- Placement -->
            <section class="form-section">
              <h3 class="section-title">
                Term and order
              </h3>
              <p class="section-hint">
                Choose the term this lesson belongs to and where it appears in the list.
              </p>

              <v-radio-group
                v-model="form.term_id"
                label="Term"
                row
                mandatory
                class="mt-0"
                :rules="[
                  v => !!v || 'Please select a term'
                ]"
              >
                <v-radio
                  v-for="term in terms"
                  :key="term.id"
                  :label="term.name"
                  :value="term.id"
                />
              </v-radio-group>

              <v-text-field
                v-model.number="form.sort_order"
                label="Display order (0 shows first)"
                type="number"
                min="0"
                outlined
                dense
                class="dark-field"
                :rules="[
                  v => v !== null && v !== '' && Number(v) >= 0 || 'Enter a valid order'
                ]"
              />

              <div class="active-row">
                <div>
                  <div class="active-title">
                    Visible to students
                  </div>
                  <div class="muted">
                    Turn off to hide the lesson without deleting it.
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

          <v-btn
            text
            class="cancel-btn"
            :disabled="saving"
            @click="closeDialog"
          >
            Cancel
          </v-btn>

          <v-btn
            class="save-btn"
            :loading="saving"
            :disabled="saving"
            @click="saveLesson"
          >
            {{ isEdit ? 'Save changes' : 'Create lesson' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ DELETE CONFIRM ============ -->
    <v-dialog v-model="deleteDialog" max-width="420" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          Delete this lesson?
        </v-card-title>
        <v-card-text class="delete-text">
          <strong>{{ deleteTarget ? deleteTarget.title : '' }}</strong>
          will be removed. This can’t be undone.
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="deleting" @click="deleteDialog = false">
            Keep lesson
          </v-btn>
          <v-btn
            class="danger-btn"
            :loading="deleting"
            :disabled="deleting"
            @click="confirmDelete"
          >
            Delete lesson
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
      deleteTarget: null,
      isEdit: false,

      gradeId: null,
      subjectId: null,
      alStream: null,

      grade: null,
      subject: null,

      grades: [],
      gradeSubjects: [],

      gradesLoading: false,
      subjectsLoading: false,

      languages: [
        { code: 'en', name: 'English' },
        { code: 'si', name: 'Sinhala' },
        { code: 'ta', name: 'Tamil' }
      ],

      alStreams: [
        { name: 'Biological Science', value: 'bio' },
        { name: 'Physical Science / Mathematics', value: 'maths' },
        { name: 'Technology', value: 'technology' },
        { name: 'Arts', value: 'arts' },
        { name: 'Commerce', value: 'commerce' }
      ],

      terms: [],
      lessons: [],
      activeTab: 0,

      termCounts: {},

      languageTab: 0,

      form: {
        id: null,

        translations: {
          en: {
            title: '',
            description: ''
          },
          si: {
            title: '',
            description: ''
          },
          ta: {
            title: '',
            description: ''
          }
        },

        term_id: null,
        sort_order: 0,
        is_active: true
      }
    }
  },

  computed: {
    filteredGrades () {
      return this.grades.filter((grade) => {
        const category = String(
          grade.category || grade.grade_category || ''
        ).toLowerCase()

        return category !== 'gov'
      })
    },

    isAlGrade () {
      if (!this.grade) { return false }

      const category = String(
        this.grade.category || this.grade.grade_category || ''
      ).toLowerCase()

      return category === 'al'
    },

    selectedStreamName () {
      const stream = this.alStreams.find(
        item => item.value === this.alStream
      )
      return stream ? stream.name : ''
    },

    selectedTerm () {
      return this.terms[this.activeTab] || null
    },

    /** Tells the admin what to do next. */
    hint () {
      if (!this.gradeId) {
        return 'Start by choosing a grade.'
      }
      if (this.isAlGrade && !this.alStream) {
        return 'A/L grades need a stream. Choose one to see its subjects.'
      }
      if (!this.subjectId) {
        return 'Now choose a subject.'
      }
      return ''
    },

    subjectPlaceholder () {
      if (!this.gradeId) { return 'Choose a grade first' }
      if (this.isAlGrade && !this.alStream) { return 'Choose a stream first' }
      return 'Choose a subject'
    }
  },

  mounted () {
    this.gradeId = this.$route.query.grade_id
      ? Number(this.$route.query.grade_id)
      : null

    this.subjectId = this.$route.query.subject_id
      ? Number(this.$route.query.subject_id)
      : null

    this.alStream = this.$route.query.al_stream || null

    this.initializePage()
  },

  methods: {
    notify (type, message) {
      try {
        if (this.$toast && typeof this.$toast[type] === 'function') {
          this.$toast[type](message)
          return
        }
      } catch (e) {
        // Fall back to console
      }

      if (type === 'error') {
        console.error(message)
      } else {
        console.log(message)
      }
    },

    hasTranslation (lesson, locale) {
      return Boolean(
        lesson.translations &&
        lesson.translations.some(t => t.locale === locale && t.title)
      )
    },

    getResponseData (response) {
      const data = response && response.data
        ? response.data.data
        : null

      // Laravel paginated responses
      if (data && !Array.isArray(data) && Array.isArray(data.data)) {
        return data.data
      }

      return data || []
    },

    async initializePage () {
      await Promise.all([
        this.loadGrades(),
        this.loadTerms()
      ])

      if (this.gradeId) {
        this.grade = this.filteredGrades.find(
          item => Number(item.id) === Number(this.gradeId)
        ) || null

        if (!this.grade) {
          this.gradeId = null
          this.subjectId = null
          this.alStream = null
          return
        }

        // Restore A/L stream from URL if available
        if (this.isAlGrade) {
          this.alStream = this.alStream || null

          // Wait until a stream is selected
          if (!this.alStream) {
            this.subjectId = null
            this.subject = null
            return
          }
        }

        await this.loadGradeSubjects()
      }

      if (this.gradeId && this.subjectId) {
        this.subject = this.gradeSubjects.find(
          item => Number(item.id) === Number(this.subjectId)
        ) || null

        if (!this.subject) {
          this.subjectId = null
        }
      }

      if (this.gradeId && this.subjectId && this.subject) {
        await this.loadAllTermCounts()
        await this.loadLessons()
      } else {
        this.lessons = []
        this.termCounts = {}
      }
    },

    async loadGrades () {
      try {
        this.gradesLoading = true

        const response = await this.$axios.get('/admin/grades')

        this.grades = this.getResponseData(response)
      } catch (error) {
        console.error('Failed to load grades:', error)
        this.notify('error', 'Failed to load grades.')
      } finally {
        this.gradesLoading = false
      }
    },

    async loadGradeSubjects () {
      if (!this.gradeId) {
        this.gradeSubjects = []
        return
      }

      if (this.isAlGrade && !this.alStream) {
        this.gradeSubjects = []
        return
      }

      try {
        this.subjectsLoading = true

        let response

        if (this.isAlGrade) {
          response = await this.$axios.get(
            `/admin/grades/${this.gradeId}/subjects`,
            {
              params: {
                al_stream: this.alStream
              }
            }
          )
        } else {
          response = await this.$axios.get(
            `/admin/grades/${this.gradeId}/lesson-subjects`
          )
        }

        this.gradeSubjects = this.getResponseData(response)
      } catch (error) {
        console.error('Failed to load grade subjects:', error)

        this.gradeSubjects = []

        this.notify(
          'error',
          'Failed to load subjects for this grade and stream.'
        )
      } finally {
        this.subjectsLoading = false
      }
    },

    async onGradeChange (value) {
      this.gradeId = value ? Number(value) : null

      this.grade = this.filteredGrades.find(
        item => Number(item.id) === Number(this.gradeId)
      ) || null

      // Reset previous selections
      this.subjectId = null
      this.subject = null
      this.alStream = null
      this.gradeSubjects = []
      this.lessons = []
      this.termCounts = {}

      if (!this.gradeId || !this.grade) {
        return
      }

      // A/L grades: wait until stream is selected
      if (this.isAlGrade) {
        return
      }

      // Normal school grades
      await this.loadGradeSubjects()
    },

    async onStreamChange (value) {
      this.alStream = value || null

      this.subjectId = null
      this.subject = null
      this.gradeSubjects = []
      this.lessons = []
      this.termCounts = {}

      if (!this.gradeId || !this.alStream) {
        return
      }

      await this.loadGradeSubjects()
    },

    async onSubjectChange (value) {
      this.subjectId = value ? Number(value) : null

      this.subject = this.gradeSubjects.find(
        item => Number(item.id) === Number(this.subjectId)
      ) || null

      this.lessons = []
      this.termCounts = {}

      if (!this.subjectId || !this.subject) {
        return
      }

      await this.loadAllTermCounts()
      await this.loadLessons()
    },

    async loadTerms () {
      try {
        const response = await this.$axios.get('/admin/exam-terms')

        this.terms = this.getResponseData(response)
          .filter(term => term.is_active)
          .sort((a, b) => a.sort_order - b.sort_order)
      } catch (error) {
        console.error('Failed to load terms:', error)
        this.notify('error', 'Failed to load exam terms.')
      }
    },

    async loadAllTermCounts () {
      if (!this.gradeId || !this.subjectId) {
        this.termCounts = {}
        return
      }

      const counts = {}

      await Promise.all(
        this.terms.map(async (term) => {
          try {
            const response = await this.$axios.get('/admin/lessons', {
              params: {
                grade_id: this.gradeId,
                subject_id: this.subjectId,
                term_id: term.id
              }
            })

            counts[term.id] = this.getResponseData(response).length
          } catch (error) {
            console.error(
              `Failed to load count for ${term.name}:`,
              error
            )
            counts[term.id] = 0
          }
        })
      )

      this.termCounts = counts
    },

    async loadLessons () {
      if (!this.gradeId || !this.subjectId || !this.selectedTerm) {
        this.lessons = []
        return
      }

      try {
        this.loading = true

        const response = await this.$axios.get('/admin/lessons', {
          params: {
            grade_id: this.gradeId,
            subject_id: this.subjectId,
            term_id: this.selectedTerm.id
          }
        })

        this.lessons = this.getResponseData(response)
          .sort((a, b) => a.sort_order - b.sort_order)
      } catch (error) {
        console.error('Failed to load lessons:', {
          status: error.response && error.response.status,
          data: error.response && error.response.data,
          message: error.message
        })

        const message =
          (error.response &&
            error.response.data &&
            error.response.data.message) ||
          'Failed to load lessons.'

        this.notify('error', message)
      } finally {
        this.loading = false
      }
    },

    async onTermChange () {
      await this.loadLessons()
    },

    resetForm () {
      this.languageTab = 0

      this.form = {
        id: null,

        translations: {
          en: {
            title: '',
            description: ''
          },
          si: {
            title: '',
            description: ''
          },
          ta: {
            title: '',
            description: ''
          }
        },

        term_id: this.selectedTerm ? this.selectedTerm.id : null,
        sort_order: 0,
        is_active: true
      }

      if (this.$refs.lessonForm) {
        this.$refs.lessonForm.resetValidation()
      }
    },

    openCreateDialog () {
      this.isEdit = false
      this.resetForm()
      this.dialog = true
    },

    editLesson (lesson) {
      this.isEdit = true
      this.languageTab = 0

      const translations = {
        en: {
          title: lesson.title || '',
          description: lesson.description || ''
        },
        si: {
          title: '',
          description: ''
        },
        ta: {
          title: '',
          description: ''
        }
      }

      // Load existing translations from API
      ;(lesson.translations || []).forEach((translation) => {
        const locale = translation.locale

        if (translations[locale]) {
          translations[locale] = {
            title: translation.title || '',
            description: translation.description || ''
          }
        }
      })

      this.form = {
        id: lesson.id,

        translations,

        term_id: lesson.exam_terms && lesson.exam_terms.length
          ? lesson.exam_terms[0].id
          : null,

        sort_order: Number(lesson.sort_order || 0),
        is_active: Boolean(lesson.is_active)
      }

      this.dialog = true

      this.$nextTick(() => {
        if (this.$refs.lessonForm) {
          this.$refs.lessonForm.resetValidation()
        }
      })
    },

    closeDialog () {
      this.dialog = false
      this.resetForm()
    },

    async saveLesson () {
      const valid = this.$refs.lessonForm.validate()

      if (!valid) {
        // The required English field lives on the first tab: show it.
        const enTitle = this.form.translations.en.title
        if (!enTitle || !enTitle.trim()) {
          this.languageTab = 0
        }
        return
      }

      if (!this.form.term_id) {
        this.notify('error', 'Please select a term.')
        return
      }

      const payload = {
        grade_id: this.gradeId,
        subject_id: this.subjectId,

        // English remains the legacy/default lesson title and description
        title: this.form.translations.en.title.trim(),
        description: this.form.translations.en.description || null,

        // Sinhala, Tamil and English translations
        translations: {
          en: {
            title: this.form.translations.en.title.trim(),
            description: this.form.translations.en.description || null
          },
          si: {
            title: this.form.translations.si.title.trim(),
            description: this.form.translations.si.description || null
          },
          ta: {
            title: this.form.translations.ta.title.trim(),
            description: this.form.translations.ta.description || null
          }
        },

        term_ids: this.form.term_id ? [this.form.term_id] : [],
        sort_order: Number(this.form.sort_order || 0),
        is_active: this.form.is_active
      }

      try {
        this.saving = true

        let response

        if (this.isEdit) {
          response = await this.$axios.put(
            `/admin/lessons/${this.form.id}`,
            payload
          )
        } else {
          response = await this.$axios.post(
            '/admin/lessons',
            payload
          )
        }

        this.notify(
          'success',
          (response.data && response.data.message) ||
            (this.isEdit
              ? 'Lesson updated successfully.'
              : 'Lesson created successfully.')
        )

        this.dialog = false
        this.resetForm()

        await this.loadLessons()
        await this.loadAllTermCounts()
      } catch (error) {
        console.error('Failed to save lesson:', {
          status: error.response && error.response.status,
          data: error.response && error.response.data,
          message: error.message
        })

        let message = 'Failed to save lesson.'

        const data = error.response && error.response.data

        if (data) {
          if (data.message) {
            message = data.message
          }

          if (data.errors) {
            const firstField = Object.keys(data.errors)[0]

            if (
              firstField &&
              Array.isArray(data.errors[firstField]) &&
              data.errors[firstField].length
            ) {
              message = `${firstField}: ${data.errors[firstField][0]}`
            }
          }
        }

        this.notify('error', message)
      } finally {
        this.saving = false
      }
    },

    askDelete (lesson) {
      this.deleteTarget = lesson
      this.deleteDialog = true
    },

    async confirmDelete () {
      const lesson = this.deleteTarget

      if (!lesson) {
        return
      }

      try {
        this.deleting = true

        await this.$axios.delete(
          `/admin/lessons/${lesson.id}`
        )

        this.notify('success', 'Lesson deleted successfully.')

        this.deleteDialog = false
        this.deleteTarget = null

        await this.loadLessons()
        await this.loadAllTermCounts()
      } catch (error) {
        console.error('Failed to delete lesson:', error)

        const message =
          (error.response &&
            error.response.data &&
            error.response.data.message) ||
          'Failed to delete lesson.'

        this.notify('error', message)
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
}
.back-btn {
  margin-top: 2px;
  background: var(--ql-hover) !important;
  color: var(--ql-text-2) !important;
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
  max-width: 580px;
  margin: 6px 0 0;
}

.panel-card {
  box-shadow: var(--ql-shadow) !important;
  background: var(--ql-surface) !important;
  border: 1px solid var(--ql-border);
  border-radius: 14px;
  overflow: hidden;
}

.section-label {
  color: var(--ql-text-2);
  font-weight: 600;
  font-size: 15px;
}
.select-hint {
  display: flex;
  align-items: center;
  color: var(--ql-accent);
  font-size: 13px;
}
.select-hint .v-icon { color: var(--ql-accent) !important; }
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
.create-btn.v-btn--disabled {
  opacity: 0.45;
}
.cancel-btn {
  color: var(--ql-muted) !important;
  text-transform: none;
  letter-spacing: 0;
}
.refresh-btn {
  color: var(--ql-accent) !important;
  text-transform: none;
  letter-spacing: 0;
}
.save-btn {
  background: linear-gradient(90deg, var(--ql-grad-a), var(--ql-grad-b)) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.danger-btn {
  background: var(--ql-red) !important;
  color: #fff !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}

/* ---------- Fields ---------- */
.dark-field ::v-deep .v-input__control .v-input__slot {
  background: var(--ql-field-bg) !important;
  border-radius: 8px;
}
.dark-field ::v-deep fieldset {
  border-color: var(--ql-border-strong) !important;
}
.dark-field ::v-deep input,
.dark-field ::v-deep textarea,
.dark-field ::v-deep .v-select__selection {
  color: var(--ql-text) !important;
}
.dark-field ::v-deep .v-label {
  color: var(--ql-muted) !important;
}
.dark-field.v-input--is-focused ::v-deep fieldset {
  border-color: var(--ql-accent) !important;
}
.dark-field ::v-deep .v-icon {
  color: var(--ql-faint) !important;
}

::v-deep .v-menu__content .v-list {
  background: var(--ql-surface-solid) !important;
}
::v-deep .v-menu__content .v-list-item__title {
  color: var(--ql-text-2) !important;
}
::v-deep .v-menu__content .v-list-item--active {
  background: var(--ql-accent-soft) !important;
}
::v-deep .v-menu__content .v-list-item:hover {
  background: var(--ql-hover) !important;
}

/* ---------- Context bar ---------- */
.context-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 18px 20px 12px;
}
.context-title {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 600;
  font-size: 18px;
}
.context-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
}
.meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--ql-neutral-soft);
  color: var(--ql-text-2);
  font-size: 12.5px;
}
.meta-chip .v-icon { color: var(--ql-muted) !important; }

/* ---------- Tabs ---------- */
.term-tabs { background: transparent !important; }
.term-tabs ::v-deep .v-tabs-bar,
.term-tabs ::v-deep .v-tabs-bar__content {
  background: transparent !important;
}
.term-tab {
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
  font-size: 14px;
  color: var(--ql-muted) !important;
}
.term-tab.v-tab--active { color: var(--ql-accent) !important; }
.tab-count {
  margin-left: 8px;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--ql-neutral-soft);
  color: var(--ql-text-2);
  font-size: 11.5px;
}
.term-tab.v-tab--active .tab-count {
  background: var(--ql-accent-soft);
  color: var(--ql-accent);
}
.divider { border-color: var(--ql-border) !important; }

.term-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.term-title {
  color: var(--ql-text);
  font-size: 16px;
  font-weight: 600;
}

/* ---------- Lesson cards ---------- */
.skeleton { background: var(--ql-subtle) !important; border-radius: 12px; }

.lesson-list { display: flex; flex-direction: column; gap: 10px; }
.lesson-card {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 14px 16px;
  background: var(--ql-subtle);
  border: 1px solid var(--ql-border);
  border-radius: 12px;
}
.lesson-card:hover {
  background: var(--ql-hover);
  border-color: var(--ql-border-strong);
}
.lesson-number {
  flex: 0 0 auto;
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: var(--ql-indigo-soft);
  color: var(--ql-indigo-text);
  font-weight: 700;
  font-size: 14px;
}
.lesson-body { flex: 1 1 auto; min-width: 0; }
.lesson-title {
  color: var(--ql-text);
  font-weight: 600;
  font-size: 15px;
  line-height: 1.35;
}
.lesson-desc {
  color: var(--ql-muted);
  font-size: 13.5px;
  line-height: 1.5;
  margin-top: 3px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.lesson-desc.is-empty { color: var(--ql-faint); font-style: italic; }

.lesson-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}
.status-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.status-pill.is-on  { background: var(--ql-green-soft); color: var(--ql-green-text); }
.status-pill.is-off { background: var(--ql-red-soft); color: var(--ql-red); }

.lang-group { display: inline-flex; gap: 4px; margin-left: 4px; }
.lang-badge {
  padding: 2px 7px;
  border-radius: 6px;
  border: 1px dashed var(--ql-border-strong);
  color: var(--ql-faint);
  font-size: 11px;
  font-weight: 700;
  cursor: default;
}
.lang-badge.done {
  border: 1px solid var(--ql-green-border);
  background: var(--ql-green-soft);
  color: var(--ql-green-text);
}

.lesson-actions { display: flex; gap: 2px; flex: 0 0 auto; }
.icon-btn.edit   { color: var(--ql-amber-text) !important; }
.icon-btn.delete { color: var(--ql-red) !important; }
.icon-btn:hover  { background: var(--ql-hover); }
.icon-btn:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }

/* ---------- Empty ---------- */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 44px 16px;
  border: 1px dashed var(--ql-border-strong);
  border-radius: 12px;
}
.empty-title {
  color: var(--ql-text-2);
  font-weight: 600;
  font-size: 16px;
  margin-top: 10px;
}
.empty-text {
  color: var(--ql-faint);
  font-size: 13.5px;
  margin-top: 4px;
}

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
.dialog-body { padding: 8px 24px !important; max-height: 68vh; }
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
.section-title {
  color: var(--ql-text);
  font-size: 15px;
  font-weight: 600;
  margin: 0;
}
.section-hint {
  color: var(--ql-muted);
  font-size: 13px;
  margin: 2px 0 14px;
}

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

.dialog-card ::v-deep .v-label { color: var(--ql-muted) !important; }
.dialog-card ::v-deep .v-radio .v-label { color: var(--ql-text-2) !important; }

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

@media (max-width: 600px) {
  .lesson-card { padding: 12px; gap: 12px; }
}
</style>
