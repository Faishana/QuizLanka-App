<template>
  <div>
    <!-- Page Header -->
    <div class="mb-6">
      <div class="d-flex align-center mb-2">
        <v-btn
          icon
          small
          class="mr-2"
          @click="$router.back()"
        >
          <v-icon>mdi-arrow-left</v-icon>
        </v-btn>

        <h1 class="page-title">
          Lesson Management
        </h1>
      </div>

      <p class="page-subtitle">
        Manage lessons according to grade, subject and school terms.
      </p>
    </div>

    <!-- Grade, Stream and Subject Selection -->
    <v-card class="panel-card mb-4" flat>
      <v-card-text>
        <v-row>
          <!-- Grade -->
          <v-col cols="12" sm="6">
            <v-select
              v-model="gradeId"
              :items="filteredGrades"
              item-text="name"
              item-value="id"
              label="Select Grade"
              placeholder="Choose a grade"
              outlined
              clearable
              hide-details
              class="dark-field"
              :loading="gradesLoading"
              @change="onGradeChange"
            />
          </v-col>

          <!-- A/L Stream (only for A/L grades) -->
          <v-col
            v-if="isAlGrade"
            cols="12"
            sm="6"
          >
            <v-select
              v-model="alStream"
              :items="alStreams"
              item-text="name"
              item-value="value"
              label="Select A/L Stream"
              placeholder="Choose your A/L stream"
              outlined
              clearable
              hide-details
              class="dark-field"
              @change="onStreamChange"
            />
          </v-col>

          <!-- Subject -->
          <v-col cols="12" sm="6">
            <v-select
              v-model="subjectId"
              :items="gradeSubjects"
              item-text="name"
              item-value="id"
              label="Select Subject"
              placeholder="Choose a subject"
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

        <div v-if="grade && subject" class="d-flex flex-wrap mt-2">
          <v-chip small color="primary" outlined class="mr-2">
            <v-icon left small>
              mdi-school
            </v-icon>
            {{ grade.name }}
          </v-chip>

          <v-chip
            v-if="isAlGrade && selectedStreamName"
            small
            color="info"
            outlined
            class="mr-2"
          >
            <v-icon left small>
              mdi-transit-connection-variant
            </v-icon>
            {{ selectedStreamName }}
          </v-chip>

          <v-chip small color="success" outlined>
            <v-icon left small>
              mdi-book-open-variant
            </v-icon>
            {{ subject.name }}
          </v-chip>
        </div>
      </v-card-text>
    </v-card>

    <!-- Lessons Card -->
    <v-card class="panel-card" flat>
      <v-card-title class="panel-title d-flex align-center flex-wrap">
        <div>
          Lessons
          <div class="text-caption grey--text mt-1">
            Organize lessons under each school term
          </div>
        </div>

        <v-spacer />

        <v-btn
          class="create-btn mt-2 mt-sm-0"
          :disabled="!grade || !subject"
          @click="openCreateDialog"
        >
          <v-icon left size="18">
            mdi-plus
          </v-icon>
          Add Lesson
        </v-btn>
      </v-card-title>

      <!-- Term Tabs -->
      <v-tabs
        v-model="activeTab"
        background-color="transparent"
        color="primary"
        show-arrows
        class="term-tabs px-4"
        @change="onTermChange"
      >
        <v-tab
          v-for="term in terms"
          :key="term.id"
        >
          {{ term.name }}
          <v-chip
            x-small
            class="ml-2"
            color="primary"
            outlined
          >
            {{ termCounts[term.id] || 0 }}
          </v-chip>
        </v-tab>
      </v-tabs>

      <v-divider />

      <v-card-text>
        <div v-if="selectedTerm" class="d-flex align-center mb-4">
          <div>
            <h3 class="text-h6 font-weight-bold">
              {{ selectedTerm.name }}
            </h3>
            <div class="text-caption grey--text">
              {{ selectedTerm.description || 'Lessons assigned to this term' }}
            </div>
          </div>

          <v-spacer />

          <v-btn
            small
            text
            color="primary"
            :loading="loading"
            @click="loadLessons"
          >
            <v-icon left small>
              mdi-refresh
            </v-icon>
            Refresh
          </v-btn>
        </div>

        <!-- Loading -->
        <div v-if="loading" class="text-center pa-10">
          <v-progress-circular
            indeterminate
            color="primary"
            size="35"
          />
          <div class="mt-3 grey--text">
            Loading lessons...
          </div>
        </div>

        <!-- Lessons List -->
        <div v-else-if="lessons.length">
          <v-list class="lesson-list" two-line>
            <v-list-item
              v-for="(lesson, index) in lessons"
              :key="lesson.id"
              class="lesson-item mb-2"
            >
              <v-list-item-avatar color="primary" size="42">
                <span class="white--text font-weight-bold">
                  {{ index + 1 }}
                </span>
              </v-list-item-avatar>

              <v-list-item-content>
                <v-list-item-title class="font-weight-bold">
                  {{ lesson.title }}
                </v-list-item-title>

                <v-list-item-subtitle>
                  {{ lesson.description || 'No description added' }}
                </v-list-item-subtitle>

                <div class="mt-2">
                  <v-chip
                    x-small
                    :color="lesson.is_active ? 'success' : 'error'"
                    outlined
                  >
                    {{ lesson.is_active ? 'Active' : 'Inactive' }}
                  </v-chip>

                  <v-chip
                    v-for="term in (lesson.exam_terms || [])"
                    :key="term.id"
                    x-small
                    class="ml-1"
                    color="primary"
                    outlined
                  >
                    {{ term.name }}
                  </v-chip>

                  <v-chip
                    v-for="locale in ['en', 'si', 'ta']"
                    :key="'lang-' + locale"
                    x-small
                    outlined
                    class="ml-1"
                    :color="
                      lesson.translations &&
                        lesson.translations.some(t => t.locale === locale && t.title)
                        ? 'success'
                        : 'grey'
                    "
                  >
                    {{ locale.toUpperCase() }}
                  </v-chip>
                </div>
              </v-list-item-content>

              <v-list-item-action>
                <div class="d-flex align-center">
                  <v-btn
                    icon
                    small
                    color="primary"
                    @click="editLesson(lesson)"
                  >
                    <v-icon small>
                      mdi-pencil
                    </v-icon>
                  </v-btn>

                  <v-btn
                    icon
                    small
                    color="error"
                    @click="deleteLesson(lesson)"
                  >
                    <v-icon small>
                      mdi-delete
                    </v-icon>
                  </v-btn>
                </div>
              </v-list-item-action>
            </v-list-item>
          </v-list>
        </div>

        <!-- Empty State -->
        <div v-else class="empty-state text-center pa-10">
          <v-icon size="55" color="grey lighten-1">
            mdi-book-open-page-variant-outline
          </v-icon>

          <h3 class="mt-4 mb-2">
            No Lessons Found
          </h3>

          <p class="grey--text">
            <template v-if="!grade || !subject">
              Please select a grade and subject to manage lessons.
            </template>
            <template v-else>
              No lessons have been added to {{ selectedTerm ? selectedTerm.name : 'this term' }} yet.
            </template>
          </p>

          <v-btn
            class="create-btn mt-3"
            :disabled="!grade || !subject"
            @click="openCreateDialog"
          >
            <v-icon left small>
              mdi-plus
            </v-icon>
            Add First Lesson
          </v-btn>
        </div>
      </v-card-text>
    </v-card>

    <!-- Create / Edit Dialog -->
    <v-dialog
      v-model="dialog"
      max-width="700"
      persistent
    >
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          {{ isEdit ? 'Edit Lesson' : 'Add New Lesson' }}

          <v-spacer />

          <v-btn icon small :disabled="saving" @click="closeDialog">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text>
          <v-form ref="lessonForm">
            <v-text-field
              :value="grade ? grade.name : ''"
              label="Grade"
              outlined
              readonly
              class="dark-field mt-3"
            />

            <v-text-field
              v-if="isAlGrade && selectedStreamName"
              :value="selectedStreamName"
              label="A/L Stream"
              outlined
              readonly
              class="dark-field"
            />

            <v-text-field
              :value="subject ? subject.name : ''"
              label="Subject"
              outlined
              readonly
              class="dark-field"
            />

            <!-- Multilingual Lesson Details -->
            <v-tabs
              v-model="languageTab"
              background-color="transparent"
              color="primary"
              grow
              class="mb-4"
            >
              <v-tab>English</v-tab>
              <v-tab>සිංහල</v-tab>
              <v-tab>தமிழ்</v-tab>
            </v-tabs>

            <v-tabs-items v-model="languageTab">
              <!-- English -->
              <v-tab-item>
                <v-text-field
                  v-model="form.translations.en.title"
                  label="Lesson Title (English)"
                  placeholder="Enter lesson title in English"
                  outlined
                  class="dark-field mt-3"
                  :rules="[
                    v => !!(v && v.trim()) || 'English lesson title is required'
                  ]"
                />

                <v-textarea
                  v-model="form.translations.en.description"
                  label="Description (English)"
                  placeholder="Enter lesson description in English"
                  outlined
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
                  class="dark-field mt-3"
                />

                <v-textarea
                  v-model="form.translations.si.description"
                  label="විස්තරය (සිංහල)"
                  placeholder="පාඩමේ විස්තරය ඇතුළත් කරන්න"
                  outlined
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
                  class="dark-field mt-3"
                />

                <v-textarea
                  v-model="form.translations.ta.description"
                  label="விளக்கம் (தமிழ்)"
                  placeholder="பாடத்தின் விளக்கத்தை உள்ளிடவும்"
                  outlined
                  rows="3"
                  class="dark-field"
                />
              </v-tab-item>
            </v-tabs-items>

            <v-radio-group
              v-model="form.term_id"
              label="Select Term"
              row
              mandatory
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
              label="Display Order"
              type="number"
              min="0"
              outlined
              class="dark-field"
              :rules="[
                v => v !== null && v !== '' && Number(v) >= 0 || 'Enter a valid order'
              ]"
            />

            <v-switch
              v-model="form.is_active"
              label="Active"
              color="success"
              inset
              class="mt-2"
            />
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
            {{ isEdit ? 'Update Lesson' : 'Save Lesson' }}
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
      dialog: false,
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

    async deleteLesson (lesson) {
      const confirmed = window.confirm(
        `Are you sure you want to delete "${lesson.title}"?`
      )

      if (!confirmed) {
        return
      }

      try {
        await this.$axios.delete(
          `/admin/lessons/${lesson.id}`
        )

        this.notify('success', 'Lesson deleted successfully.')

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
      }
    }
  }
}
</script>

<style scoped>
.info-card {
  border-radius: 12px;
}

.info-label {
  font-size: 12px;
  color: #9ca3af;
  margin-bottom: 4px;
}

.info-value {
  font-size: 17px;
  font-weight: 600;
}

.term-tabs {
  min-height: 55px;
}

.lesson-list {
  background: transparent;
}

.lesson-item {
  border: 1px solid rgba(128, 128, 128, 0.18);
  border-radius: 10px;
  padding: 8px 12px;
}

.lesson-item:hover {
  background: rgba(128, 128, 128, 0.05);
}

.empty-state {
  border: 1px dashed rgba(128, 128, 128, 0.3);
  border-radius: 12px;
}

.empty-state h3 {
  font-size: 18px;
  font-weight: 600;
}

.dialog-card {
  border-radius: 14px;
}

.dialog-title {
  font-weight: 700;
}

@media (max-width: 600px) {
  .lesson-item {
    padding: 6px;
  }
}
</style>
