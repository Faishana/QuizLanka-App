<template>
  <div class="past-paper-page">
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <h1 class="page-title">
          {{ editMode ? 'Edit past paper' : 'Add past paper' }}
        </h1>
        <p class="page-subtitle">
          {{
            editMode
              ? 'Update the paper details, edit its questions, then save everything at once.'
              : 'Describe the paper, then type in its multiple-choice questions one by one. Nothing is saved until you press Save & Finish.'
          }}
        </p>
      </div>

      <div class="head-actions">
        <v-btn outlined class="ghost-btn" @click="$router.push('/past-papers/past-paper-questions')">
          <v-icon left size="18">
            mdi-file-document-multiple-outline
          </v-icon>
          View past papers
        </v-btn>

        <v-btn outlined class="ghost-btn" @click="$router.push('/questions')">
          <v-icon left size="18">
            mdi-arrow-left
          </v-icon>
          Question bank
        </v-btn>
      </div>
    </div>

    <!-- ============ LOADING ============ -->
    <v-card v-if="loadingPaper" class="panel-card" flat>
      <v-card-text class="text-center py-10">
        <v-progress-circular indeterminate color="var(--ql-accent)" size="42" />
        <div class="loading-text mt-4">
          Loading past paper…
        </div>
      </v-card-text>
    </v-card>

    <template v-else>
      <!-- ============ PAPER DETAILS ============ -->
      <v-card class="panel-card mb-6" flat>
        <div class="card-head">
          <span class="card-icon cyan">
            <v-icon size="20">mdi-file-document-outline</v-icon>
          </span>
          <div>
            <div class="card-title">
              Paper details
            </div>
            <div class="card-sub">
              These apply to every question in the paper.
            </div>
          </div>
        </div>

        <v-card-text class="pt-0">
          <!-- Which exam -->
          <h3 class="group-title">
            Which exam is it for?
          </h3>
          <v-row dense>
            <v-col cols="12" md="3">
              <v-select
                v-model="paper.grade_id"
                :items="grades"
                item-text="name"
                item-value="id"
                label="Grade"
                outlined
                dense
                hide-details
                class="dark-field"
                :loading="loadingGrades"
              />
            </v-col>

            <!-- Stream (only for A/L, not for Government) -->
            <v-col v-if="isAlGrade && !isGovGrade" cols="12" md="3">
              <v-select
                v-model="paper.al_stream"
                :items="streamOptions"
                item-text="text"
                item-value="value"
                label="A/L stream"
                outlined
                dense
                hide-details
                class="dark-field"
              />
            </v-col>

            <!-- Government Exam Type -->
            <v-col v-if="isGovGrade" cols="12" md="3">
              <v-select
                v-model="paper.government_exam_id"
                :items="governmentExams"
                item-text="name"
                item-value="id"
                label="Government exam"
                placeholder="Select exam type"
                outlined
                dense
                hide-details
                class="dark-field"
                :loading="loadingGovernmentExams"
                :disabled="loadingGovernmentExams"
              />
            </v-col>

            <!-- Government Exam Subject -->
            <v-col v-if="isGovGrade" cols="12" md="3">
              <v-select
                v-model="paper.government_exam_subject_id"
                :items="governmentExamSubjects"
                item-text="name"
                item-value="id"
                label="Exam subject"
                placeholder="Select exam subject"
                outlined
                dense
                hide-details
                class="dark-field"
                :loading="loadingGovernmentSubjects"
                :disabled="!paper.government_exam_id || loadingGovernmentSubjects"
              />
            </v-col>

            <!-- Normal School Subject -->
            <v-col v-if="paper.grade_id && !isGovGrade" cols="12" md="3">
              <v-select
                v-model="paper.subject_id"
                :items="filteredSubjects"
                item-text="name"
                item-value="id"
                label="Subject"
                outlined
                dense
                hide-details="auto"
                class="dark-field"
                :loading="loadingSubjects"
                :disabled="!canSelectSubject"
                :hint="subjectHint"
                :persistent-hint="!canSelectSubject"
              />
            </v-col>
          </v-row>

          <!-- About the paper -->
          <h3 class="group-title mt-5">
            About the paper
          </h3>
          <v-row dense>
            <v-col cols="12" md="6">
              <v-text-field
                v-model="paper.title"
                label="Paper name"
                placeholder="Example: GCE O/L Mathematics 2024"
                outlined
                dense
                hide-details
                class="dark-field"
              />
            </v-col>

            <v-col cols="6" md="2">
              <v-select
                v-model="paper.year"
                :items="years"
                label="Year"
                outlined
                dense
                hide-details
                class="dark-field"
              />
            </v-col>

            <v-col cols="6" md="2">
              <v-select
                v-model="paper.medium"
                :items="mediums"
                item-text="text"
                item-value="value"
                label="Medium"
                outlined
                dense
                hide-details
                class="dark-field"
              />
            </v-col>

            <v-col cols="12" md="2">
              <v-text-field
                v-model.number="paper.paper_number"
                type="number"
                label="Paper no."
                placeholder="1"
                outlined
                dense
                hide-details
                class="dark-field"
                min="1"
              />
            </v-col>
          </v-row>

          <!-- Settings -->
          <h3 class="group-title mt-5">
            Paper settings
          </h3>
          <v-row dense>
            <v-col cols="12" sm="6" md="3">
              <v-text-field
                v-model.number="paper.total_questions"
                type="number"
                label="Total questions"
                placeholder="40"
                outlined
                dense
                hide-details
                class="dark-field"
                min="1"
              />
            </v-col>

            <v-col cols="12" sm="6" md="3">
              <v-text-field
                v-model.number="paper.time_limit_minutes"
                type="number"
                label="Time limit"
                placeholder="60"
                outlined
                dense
                hide-details
                class="dark-field"
                min="1"
                max="600"
                suffix="min"
                prepend-inner-icon="mdi-clock-time-four-outline"
              />
            </v-col>
          </v-row>
        </v-card-text>
      </v-card>

      <v-row>
        <!-- ============ QUESTION EDITOR ============ -->
        <v-col cols="12" lg="8">
          <v-card ref="editor" class="panel-card" flat>
            <div class="card-head">
              <span class="card-icon violet">
                <v-icon size="20">mdi-help-circle-outline</v-icon>
              </span>
              <div>
                <div class="card-title">
                  {{ editingQuestionIndex !== null ? `Editing question ${currentQuestionNumber}` : `Question ${currentQuestionNumber}` }}
                </div>
                <div class="card-sub">
                  {{ optionKeys.length }} answer options
                  <template v-if="isAlGrade">
                    (A/L papers use A to E)
                  </template>
                </div>
              </div>
              <v-spacer />
              <v-chip small class="number-chip">
                #{{ currentQuestionNumber }}
              </v-chip>
            </div>

            <v-alert
              v-if="editingQuestionIndex !== null"
              dense
              text
              type="info"
              class="mx-4 mb-0 mt-0 edit-banner"
            >
              <div class="d-flex align-center flex-wrap">
                <span>
                  You are editing a question you already entered. Save to update it in place.
                </span>
                <v-spacer />
                <v-btn small text color="info" @click="clearCurrentQuestion">
                  Cancel editing
                </v-btn>
              </div>
            </v-alert>

            <v-card-text>
              <!-- Question text -->
              <div class="field-label">
                Question <span class="required">*</span>
              </div>
              <v-textarea
                v-model="currentQuestion.question_text"
                outlined
                rows="3"
                auto-grow
                placeholder="Type the question here…"
                class="dark-field"
                hide-details
              />

              <!-- Question image -->
              <div class="field-label mt-5">
                Question image <span class="optional">Optional</span>
              </div>

              <div class="question-image-section">
                <div
                  v-if="currentQuestion.image_preview_url || currentQuestion.image_url"
                  class="question-image-preview"
                >
                  <img
                    :src="currentQuestion.image_preview_url || currentQuestion.image_url"
                    alt="Question image"
                    @error="handleImagePreviewError"
                  >

                  <v-btn
                    small
                    icon
                    class="remove-image-btn"
                    aria-label="Remove image"
                    @click="removeQuestionImage"
                  >
                    <v-icon size="20">
                      mdi-close
                    </v-icon>
                  </v-btn>
                </div>

                <div
                  v-else
                  class="question-image-upload"
                  role="button"
                  tabindex="0"
                  @click="openImagePicker"
                  @keyup.enter="openImagePicker"
                >
                  <v-icon size="30" color="var(--ql-accent)">
                    mdi-image-plus-outline
                  </v-icon>
                  <div class="upload-title">
                    Add an image
                  </div>
                  <div class="upload-subtitle">
                    JPG, PNG or WEBP · up to 5 MB
                  </div>
                </div>

                <input
                  ref="questionImageInput"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  class="d-none"
                  @change="handleImageSelected"
                >

                <div v-if="uploadingImage" class="image-upload-progress">
                  <v-progress-linear indeterminate height="4" rounded />
                  <span>Uploading image…</span>
                </div>
              </div>

              <!-- Options -->
              <div class="d-flex align-center mt-5 mb-1">
                <div class="field-label mb-0">
                  Answer options <span class="required">*</span>
                </div>
                <v-spacer />
                <span
                  class="correct-status"
                  :class="{ 'is-set': currentQuestion.correct_answer }"
                >
                  <v-icon size="15">
                    {{ currentQuestion.correct_answer ? 'mdi-check-circle' : 'mdi-alert-circle-outline' }}
                  </v-icon>
                  {{ currentQuestion.correct_answer ? `Correct answer: ${currentQuestion.correct_answer}` : 'Pick the correct answer' }}
                </span>
              </div>
              <p class="section-hint">
                Click a letter to mark that option as the correct answer.
              </p>

              <v-row dense>
                <v-col
                  v-for="key in optionKeys"
                  :key="key"
                  cols="12"
                  md="6"
                >
                  <div
                    class="option-row"
                    :class="{ 'option-row--correct': currentQuestion.correct_answer === key }"
                  >
                    <button
                      type="button"
                      class="option-letter"
                      :class="{ 'is-correct': currentQuestion.correct_answer === key }"
                      :aria-pressed="currentQuestion.correct_answer === key"
                      :aria-label="`Mark option ${key} as the correct answer`"
                      @click="currentQuestion.correct_answer = key"
                    >
                      {{ key }}
                    </button>

                    <v-text-field
                      v-model="currentQuestion.options[key]"
                      outlined
                      dense
                      :placeholder="`Option ${key}`"
                      class="dark-field"
                      hide-details
                    />
                  </div>
                </v-col>
              </v-row>

              <!-- Difficulty -->
              <v-row dense class="mt-4">
                <v-col cols="12" md="4">
                  <div class="field-label">
                    Difficulty
                  </div>
                  <v-select
                    v-model="currentQuestion.difficulty"
                    :items="difficultyOptions"
                    item-text="text"
                    item-value="value"
                    outlined
                    dense
                    class="dark-field"
                    hide-details
                  />
                </v-col>
              </v-row>

              <!-- Explanation -->
              <div class="field-label mt-5">
                Explanation <span class="optional">Optional</span>
              </div>
              <v-textarea
                v-model="currentQuestion.explanation"
                outlined
                rows="2"
                auto-grow
                placeholder="Why is this the right answer?"
                class="dark-field"
                hide-details
              />
            </v-card-text>

            <v-card-actions class="question-actions">
              <v-btn
                text
                class="clear-btn"
                :disabled="saving || uploadingImage"
                @click="clearCurrentQuestion"
              >
                <v-icon left size="18">
                  mdi-eraser
                </v-icon>
                Clear form
              </v-btn>

              <v-spacer />

              <v-btn
                outlined
                class="save-finish-btn"
                :disabled="saving || uploadingImage"
                @click="saveAndFinish"
              >
                <v-icon left size="18">
                  mdi-content-save-outline
                </v-icon>
                Save &amp; finish
              </v-btn>

              <v-btn
                class="save-next-btn"
                :loading="saving"
                :disabled="uploadingImage"
                @click="saveAndNext"
              >
                <v-icon left size="18">
                  {{ editingQuestionIndex !== null ? 'mdi-check' : 'mdi-arrow-right' }}
                </v-icon>
                {{ editingQuestionIndex !== null ? 'Update question' : 'Add & next' }}
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-col>

        <!-- ============ SIDEBAR: PROGRESS + ENTERED ============ -->
        <v-col cols="12" lg="4">
          <div class="sidebar">
            <v-card class="panel-card mb-4" flat>
              <v-card-text>
                <div class="d-flex align-center justify-space-between mb-2">
                  <div>
                    <div class="progress-label">
                      Questions entered
                    </div>
                    <div class="progress-count">
                      {{ questions.length }}
                      <span v-if="paper.total_questions">/ {{ paper.total_questions }}</span>
                    </div>
                  </div>

                  <v-chip small class="progress-chip">
                    {{ progressPercentage }}%
                  </v-chip>
                </div>

                <v-progress-linear
                  :value="progressPercentage"
                  height="7"
                  rounded
                  color="var(--ql-accent)"
                  background-color="var(--ql-track)"
                />
              </v-card-text>
            </v-card>

            <v-card class="panel-card" flat>
              <div class="card-head card-head--compact">
                <div class="card-title">
                  Entered questions
                </div>
                <v-spacer />
                <v-chip x-small class="count-chip">
                  {{ questions.length }}
                </v-chip>
              </div>

              <div v-if="!questions.length" class="entered-empty">
                <v-icon size="30" color="var(--ql-faint)">
                  mdi-playlist-plus
                </v-icon>
                <div>
                  Questions you add will be listed here. Click one to edit it.
                </div>
              </div>

              <div v-else class="entered-list">
                <div
                  v-for="(question, index) in questions"
                  :key="question.temp_id"
                  class="entered-question"
                  :class="{ 'is-editing': editingQuestionIndex === index }"
                >
                  <button
                    type="button"
                    class="entered-main"
                    :disabled="saving"
                    @click="editQuestion(index)"
                  >
                    <span class="entered-number">{{ index + 1 }}</span>
                    <span class="entered-body">
                      <span class="entered-text">{{ question.question_text }}</span>
                      <span class="entered-meta">
                        <span class="meta-pill answer">Answer {{ question.correct_answer }}</span>
                        <span class="meta-pill" :class="getDifficultyClass(question.difficulty)">
                          {{ question.difficulty }}
                        </span>
                        <span v-if="question.image_url" class="meta-pill image">
                          <v-icon size="12">mdi-image-outline</v-icon>
                        </span>
                      </span>
                    </span>
                  </button>

                  <v-tooltip left>
                    <template #activator="{ on, attrs }">
                      <v-btn
                        icon
                        small
                        class="remove-question-btn"
                        aria-label="Remove question"
                        :disabled="saving"
                        v-bind="attrs"
                        v-on="on"
                        @click="removeQuestion(index)"
                      >
                        <v-icon size="18">
                          mdi-trash-can-outline
                        </v-icon>
                      </v-btn>
                    </template>
                    <span>Remove</span>
                  </v-tooltip>
                </div>
              </div>
            </v-card>
          </div>
        </v-col>
      </v-row>
    </template>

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
      saving: false,

      snackbar: false,
      snackbarMessage: '',
      snackbarColor: 'success',

      editMode: false,
      editingPaperId: null,
      loadingPaper: false,

      loadingGrades: false,
      loadingSubjects: false,

      loadingGovernmentExams: false,
      loadingGovernmentSubjects: false,

      uploadingImage: false,

      grades: [],
      subjects: [],

      governmentExams: [],
      governmentExamSubjects: [],

      paper: {
        grade_id: null,
        subject_id: null,

        // Government Exam fields
        government_exam_id: null,
        government_exam_subject_id: null,

        al_stream: null,
        year: null,
        medium: 'si',
        title: '',
        paper_number: null,
        total_questions: 40,
        time_limit_minutes: 60
      },

      years: Array.from(
        { length: 30 },
        (_, index) => 2026 - index
      ),

      mediums: [
        { text: 'Sinhala Medium', value: 'si' },
        { text: 'English Medium', value: 'en' },
        { text: 'Tamil Medium', value: 'ta' }
      ],

      streamOptions: [
        { text: 'Biological Science', value: 'bio' },
        { text: 'Physical Science / Maths', value: 'maths' },
        { text: 'Technology', value: 'technology' },
        { text: 'Arts', value: 'arts' },
        { text: 'Commerce', value: 'commerce' }
      ],

      difficultyOptions: [
        { text: 'Easy', value: 'easy' },
        { text: 'Medium', value: 'medium' },
        { text: 'Hard', value: 'hard' }
      ],

      questions: [],

      // Track the original position of the question being edited
      editingQuestionIndex: null,

      currentQuestion: {
        question_text: '',
        image_url: null,
        image_preview_url: null,
        options: {
          A: '',
          B: '',
          C: '',
          D: '',
          E: ''
        },
        correct_answer: '',
        difficulty: 'medium',
        explanation: ''
      }
    }
  },

  computed: {
    isAlGrade () {
      if (!this.paper.grade_id) {
        return false
      }

      const grade = this.grades.find(
        g => Number(g.id) === Number(this.paper.grade_id)
      )

      return !!(grade && grade.category === 'al')
    },

    isGovGrade () {
      if (!this.paper.grade_id) {
        return false
      }

      const grade = this.grades.find(
        g => Number(g.id) === Number(this.paper.grade_id)
      )

      if (!grade) {
        return false
      }

      const category = String(grade.category || '').toLowerCase()
      const slug = String(grade.slug || '').toLowerCase()

      return (
        category === 'government exam' ||
        category === 'gov' ||
        slug === 'gov'
      )
    },

    canSelectSubject () {
      if (!this.paper.grade_id || this.isGovGrade) {
        return false
      }

      if (this.isAlGrade) {
        return !!this.paper.al_stream
      }

      return true
    },

    subjectHint () {
      if (!this.paper.grade_id) {
        return 'Select a grade first'
      }

      if (this.isGovGrade) {
        return ''
      }

      if (this.isAlGrade && !this.paper.al_stream) {
        return 'Select an A/L stream first'
      }

      if (this.loadingSubjects) {
        return 'Loading subjects...'
      }

      return ''
    },

    // Dynamic option keys based on exam category
    optionKeys () {
      return this.isAlGrade
        ? ['A', 'B', 'C', 'D', 'E']
        : ['A', 'B', 'C', 'D']
    },

    // Correct answer dropdown options (same as optionKeys)
    answerOptions () {
      return this.optionKeys
    },

    currentQuestionNumber () {
      return this.editingQuestionIndex !== null
        ? this.editingQuestionIndex + 1
        : this.questions.length + 1
    },

    progressPercentage () {
      if (!this.paper.total_questions) {
        return 0
      }

      const percentage =
        (this.questions.length / this.paper.total_questions) * 100

      return Math.min(Math.round(percentage), 100)
    },

    filteredSubjects () {
      return this.subjects
    }
  },

  watch: {
    // Grade changes
    'paper.grade_id' (newValue, oldValue) {
      if (this.loadingPaper) {
        return
      }

      if (String(newValue) === String(oldValue)) {
        return
      }

      // Reset previous selections
      this.paper.subject_id = null
      this.paper.al_stream = null
      this.paper.government_exam_id = null
      this.paper.government_exam_subject_id = null

      this.subjects = []
      this.governmentExams = []
      this.governmentExamSubjects = []

      if (!newValue) {
        return
      }

      if (this.isGovGrade) {
        this.loadGovernmentExams()
      } else {
        this.loadSubjects()
      }
    },

    // Government Exam changes
    'paper.government_exam_id' (newValue, oldValue) {
      if (this.loadingPaper) {
        return
      }

      if (String(newValue) === String(oldValue)) {
        return
      }

      this.paper.government_exam_subject_id = null
      this.governmentExamSubjects = []

      if (newValue) {
        this.loadGovernmentExamSubjects(newValue)
      }
    },

    // A/L stream changes
    'paper.al_stream' (newValue, oldValue) {
      if (this.loadingPaper) {
        return
      }

      if (newValue === oldValue) {
        return
      }

      this.paper.subject_id = null

      if (this.paper.grade_id && this.isAlGrade) {
        this.loadSubjects()
      }
    },

    // Keep correct answer valid when grade changes between O/L and A/L
    optionKeys (newKeys, oldKeys) {
      if (!this.currentQuestion.correct_answer) {
        return
      }

      if (!newKeys.includes(this.currentQuestion.correct_answer)) {
        this.currentQuestion.correct_answer = ''
      }
    }
  },

  async mounted () {
    await this.loadGrades()

    const editId = this.$route.query.edit

    if (editId) {
      this.editMode = true
      this.editingPaperId = Number(editId)

      await this.loadPastPaper(this.editingPaperId)
    }
  },

  methods: {
    // =====================================================
    // LOAD GRADES
    // =====================================================
    async loadGrades () {
      this.loadingGrades = true

      try {
        const response = await this.$axios.get('/public/grades')
        const data = response.data

        if (data.success) {
          this.grades = data.data || []
        } else {
          this.showError(data.message || 'Unable to load grades.')
        }
      } catch (error) {
        this.handleApiError(error, 'Unable to load grades.')
      } finally {
        this.loadingGrades = false
      }
    },

    // =====================================================
    // LOAD SCHOOL SUBJECTS (Scholarship / O/L / A/L)
    // =====================================================
    async loadSubjects () {
      if (!this.paper.grade_id || this.isGovGrade) {
        this.subjects = []
        return
      }

      this.loadingSubjects = true

      try {
        const params = {
          grade_id: this.paper.grade_id
        }

        if (this.isAlGrade && this.paper.al_stream) {
          params.al_stream = this.paper.al_stream
        }

        const response = await this.$axios.get('/public/subjects', {
          params
        })

        const data = response.data

        if (data.success) {
          this.subjects = data.data || []
        } else {
          this.subjects = []
          this.showError(data.message || 'Unable to load subjects.')
        }
      } catch (error) {
        this.subjects = []
        this.handleApiError(error, 'Unable to load subjects.')
      } finally {
        this.loadingSubjects = false
      }
    },

    // =====================================================
    // LOAD GOVERNMENT EXAMS
    // =====================================================
    async loadGovernmentExams () {
      this.loadingGovernmentExams = true

      try {
        const response = await this.$axios.get(
          '/admin/government-exams',
          {
            params: {
              is_active: 1,
              per_page: 100
            }
          }
        )

        const data = response.data

        this.governmentExams =
          data?.data?.data || []
      } catch (error) {
        console.error('Load government exams error:', error)

        this.governmentExams = []

        this.handleApiError(
          error,
          'Unable to load government exams.'
        )
      } finally {
        this.loadingGovernmentExams = false
      }
    },

    // =====================================================
    // LOAD GOVERNMENT EXAM SUBJECTS
    // =====================================================
    async loadGovernmentExamSubjects (examId) {
      if (!examId) {
        this.governmentExamSubjects = []
        return
      }

      this.loadingGovernmentSubjects = true

      try {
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

        const data = response.data

        this.governmentExamSubjects =
          data?.data?.data || []
      } catch (error) {
        console.error(
          'Load government exam subjects error:',
          error
        )

        this.governmentExamSubjects = []

        this.handleApiError(
          error,
          'Unable to load government exam subjects.'
        )
      } finally {
        this.loadingGovernmentSubjects = false
      }
    },

    // =====================================================
    // LOAD PAST PAPER - EDIT MODE
    // =====================================================
    async loadPastPaper (id) {
      this.loadingPaper = true

      try {
        const response = await this.$axios.get(
          `/admin/past-papers/${id}`
        )

        const data = response.data

        if (!data.success) {
          throw new Error(
            data.message || 'Unable to load past paper.'
          )
        }

        const pastPaper = data.data

        // Load paper information (School + Government)
        this.paper = {
          grade_id: pastPaper.grade_id || null,
          subject_id: pastPaper.subject_id || null,

          government_exam_id:
            pastPaper.government_exam_subject?.government_exam_id ||
            pastPaper.government_exam_id ||
            null,

          government_exam_subject_id:
            pastPaper.government_exam_subject_id || null,

          al_stream: pastPaper.al_stream || null,
          year: pastPaper.year,
          medium: pastPaper.medium,
          title: pastPaper.title,

          paper_number: pastPaper.paper_number ?? null,

          total_questions: Number(
            pastPaper.total_questions || 40
          ),

          time_limit_minutes: Number(
            pastPaper.time_limit_minutes || 60
          )
        }

        // Load the correct subject list.
        if (this.isGovGrade) {
          await this.loadGovernmentExams()

          if (this.paper.government_exam_id) {
            await this.loadGovernmentExamSubjects(
              this.paper.government_exam_id
            )
          }
        } else {
          await this.loadSubjects()
        }

        // Load existing questions.
        this.questions = (pastPaper.questions || []).map(question => ({
          temp_id: `existing-${question.id}`,
          id: question.id,
          question_number: question.question_number,
          question_text: question.question_text,

          // Original R2 URL - used when saving to database
          image_url: question.image_url || null,

          // Temporary signed URL - used only for Admin preview
          image_preview_url: question.admin_preview_url || null,

          options: {
            A: this.getOptionText(question, 'A'),
            B: this.getOptionText(question, 'B'),
            C: this.getOptionText(question, 'C'),
            D: this.getOptionText(question, 'D'),
            E: this.getOptionText(question, 'E')
          },

          correct_answer: question.correct_answer,
          difficulty: question.difficulty || 'medium',
          explanation: question.explanation || ''
        }))

        this.clearCurrentQuestion()
      } catch (error) {
        this.handleApiError(error, 'Unable to load past paper.')

        this.$router.push('/questions/past-paper-quizes')
      } finally {
        this.loadingPaper = false
      }
    },

    // =====================================================
    // GET OPTION TEXT
    // =====================================================
    getOptionText (question, key) {
      const option = (question.options || []).find(
        item => item.option_key === key
      )

      return option ? option.option_text : ''
    },

    // =====================================================
    // OPEN IMAGE PICKER
    // =====================================================
    openImagePicker () {
      if (this.uploadingImage) {
        return
      }

      if (this.$refs.questionImageInput) {
        this.$refs.questionImageInput.click()
      }
    },

    // =====================================================
    // IMAGE SELECTED
    // =====================================================
    async handleImageSelected (event) {
      const files = event.target.files

      if (!files || !files.length) {
        return
      }

      const file = files[0]

      const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp'
      ]

      if (!allowedTypes.includes(file.type)) {
        this.showError('Please select a JPG, JPEG, PNG or WEBP image.')
        this.resetImageInput()
        return
      }

      const maxSize = 5 * 1024 * 1024

      if (file.size > maxSize) {
        this.showError('Image size must be 5MB or less.')
        this.resetImageInput()
        return
      }

      await this.uploadQuestionImage(file)
    },

    // =====================================================
    // UPLOAD QUESTION IMAGE
    // =====================================================
    async uploadQuestionImage (file) {
      this.uploadingImage = true

      try {
        const formData = new FormData()
        formData.append('image', file)

        const response = await this.$axios.post(
          '/admin/past-papers/upload-image',
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          }
        )

        const data = response.data

        if (!data.success || !data.data) {
          throw new Error(data.message || 'Image upload failed.')
        }

        const imageUrl = data.data.image_url
        const previewUrl = data.data.admin_preview_url

        if (!imageUrl) {
          throw new Error(
            'Image uploaded, but image URL was not returned.'
          )
        }

        // Original R2 URL - save this in the database
        this.currentQuestion.image_url = imageUrl

        // Signed URL - use only for Admin preview
        this.currentQuestion.image_preview_url =
          previewUrl || imageUrl

        this.showSuccess('Question image uploaded successfully.')
      } catch (error) {
        console.error('Past Paper Image Upload Error:', error)

        this.handleApiError(
          error,
          'Unable to upload question image.'
        )
      } finally {
        this.uploadingImage = false
        this.resetImageInput()
      }
    },

    handleImagePreviewError (event) {
      console.error(
        'Question image failed to load:',
        event.target.src
      )

      // Hide the broken preview so the original image_url
      // can be used as the fallback in the template
      this.currentQuestion.image_preview_url = null
    },

    // =====================================================
    // REMOVE QUESTION IMAGE
    // =====================================================
    removeQuestionImage () {
      this.currentQuestion.image_url = null
      this.currentQuestion.image_preview_url = null
      this.resetImageInput()
    },

    // =====================================================
    // RESET FILE INPUT
    // =====================================================
    resetImageInput () {
      if (this.$refs.questionImageInput) {
        this.$refs.questionImageInput.value = ''
      }
    },

    // =====================================================
    // VALIDATE PAPER
    // =====================================================
    validatePaper () {
      if (!this.paper.grade_id) {
        this.showError('Please select a grade.')
        return false
      }

      if (this.isGovGrade) {
        if (!this.paper.government_exam_id) {
          this.showError('Please select a Government Exam Type.')
          return false
        }

        if (!this.paper.government_exam_subject_id) {
          this.showError('Please select a Government Exam Subject.')
          return false
        }
      } else {
        if (this.isAlGrade && !this.paper.al_stream) {
          this.showError('Please select the A/L stream.')
          return false
        }

        if (!this.paper.subject_id) {
          this.showError('Please select a subject.')
          return false
        }
      }

      if (!this.paper.year) {
        this.showError('Please select the paper year.')
        return false
      }

      if (!this.paper.medium) {
        this.showError('Please select the medium.')
        return false
      }

      if (!this.paper.title || !this.paper.title.trim()) {
        this.showError('Please enter the paper name.')
        return false
      }

      const totalQuestions = Number(this.paper.total_questions)

      if (
        !Number.isInteger(totalQuestions) ||
        totalQuestions < 1
      ) {
        this.showError(
          'Total questions must be a valid number greater than zero.'
        )
        return false
      }

      const timeLimit = Number(this.paper.time_limit_minutes)

      if (
        !Number.isInteger(timeLimit) ||
        timeLimit < 1 ||
        timeLimit > 600
      ) {
        this.showError(
          'Time limit must be between 1 and 600 minutes.'
        )
        return false
      }

      if (this.questions.length > totalQuestions) {
        this.showError(
          'Entered questions cannot exceed total questions.'
        )
        return false
      }

      return true
    },

    // =====================================================
    // VALIDATE QUESTION
    // =====================================================
    validateQuestion () {
      if (
        !this.currentQuestion.question_text ||
        !this.currentQuestion.question_text.trim()
      ) {
        this.showError('Please enter the question.')
        return false
      }

      for (const key of this.optionKeys) {
        const value = this.currentQuestion.options[key]

        if (!value || !value.trim()) {
          this.showError(`Please enter Option ${key}.`)
          return false
        }
      }

      if (!this.currentQuestion.correct_answer) {
        this.showError('Please select the correct answer.')
        return false
      }

      if (!this.optionKeys.includes(this.currentQuestion.correct_answer)) {
        this.showError('Please select a valid correct answer.')
        return false
      }

      return true
    },

    // =====================================================
    // BUILD QUESTION
    // =====================================================
    buildQuestionObject (questionNumber) {
      return {
        temp_id: Date.now() + Math.random(),

        question_number: questionNumber,

        question_text: this.currentQuestion.question_text.trim(),

        // Original R2 URL
        image_url: this.currentQuestion.image_url || null,

        // Admin preview only
        image_preview_url:
          this.currentQuestion.image_preview_url || null,

        options: Object.fromEntries(
          this.optionKeys.map(key => [
            key,
            this.currentQuestion.options[key].trim()
          ])
        ),

        correct_answer: this.currentQuestion.correct_answer,

        difficulty: this.currentQuestion.difficulty || 'medium',

        explanation: this.currentQuestion.explanation
          ? this.currentQuestion.explanation.trim()
          : null
      }
    },

    // =====================================================
    // EDIT ENTERED QUESTION
    // =====================================================
    editQuestion (index) {
      const question = this.questions[index]

      if (!question) {
        return
      }

      // Remember the original question position
      this.editingQuestionIndex = index

      this.currentQuestion = {
        question_text: question.question_text,

        image_url: question.image_url || null,
        image_preview_url: question.image_preview_url || null,

        options: {
          A: question.options.A || '',
          B: question.options.B || '',
          C: question.options.C || '',
          D: question.options.D || '',
          E: question.options.E || ''
        },

        correct_answer: question.correct_answer,

        difficulty: question.difficulty || 'medium',

        explanation: question.explanation || ''
      }

      // IMPORTANT:
      // Do not remove the question from the array.
      // Keep its original position.

      this.showSuccess('Question loaded for editing.')

      // Bring the editor into view
      this.$nextTick(() => {
        const editor = this.$refs.editor
        const el = editor && editor.$el

        if (el && typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        } else if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }
      })
    },

    // =====================================================
    // SAVE & ADD NEXT
    // =====================================================
    saveAndNext () {
      if (this.saving || this.uploadingImage) {
        return
      }

      if (!this.validatePaper()) {
        return
      }

      if (!this.validateQuestion()) {
        return
      }

      const isEditing = this.editingQuestionIndex !== null

      // Check question limit only when adding a new question
      if (
        !isEditing &&
        this.questions.length >= Number(this.paper.total_questions)
      ) {
        this.showError(
          'All questions for this paper have already been entered.'
        )
        return
      }

      if (isEditing) {
        // Update the existing question at its original position
        const index = this.editingQuestionIndex
        const existingQuestion = this.questions[index]

        const updatedQuestion = {
          ...this.buildQuestionObject(index + 1),

          // Preserve original identifiers
          temp_id: existingQuestion.temp_id,
          id: existingQuestion.id,
          question_number: existingQuestion.question_number
        }

        this.$set(this.questions, index, updatedQuestion)

        this.showSuccess('Question updated successfully.')
      } else {
        // Add a new question at the end
        const question = this.buildQuestionObject(
          this.questions.length + 1
        )

        this.questions.push(question)

        this.showSuccess('Question added successfully.')
      }

      // Reset editing state
      this.editingQuestionIndex = null

      this.clearCurrentQuestion()

      // Update question numbers without changing order
      this.questions.forEach((question, index) => {
        question.question_number = index + 1
      })
    },

    // =====================================================
    // SAVE & FINISH
    // =====================================================
    async saveAndFinish () {
      if (!this.validatePaper()) {
        return
      }

      if (this.uploadingImage) {
        this.showError(
          'Please wait until the image upload finishes.'
        )
        return
      }

      const hasCurrentQuestion = Boolean(
        (this.currentQuestion.question_text || '').trim() ||
        (this.currentQuestion.options.A || '').trim() ||
        (this.currentQuestion.options.B || '').trim() ||
        (this.currentQuestion.options.C || '').trim() ||
        (this.currentQuestion.options.D || '').trim() ||
        (this.currentQuestion.options.E || '').trim() ||
        this.currentQuestion.image_url
      )

      if (hasCurrentQuestion) {
        if (!this.validateQuestion()) {
          return
        }

        const isEditing = this.editingQuestionIndex !== null

        if (
          !isEditing &&
          this.questions.length >= Number(this.paper.total_questions)
        ) {
          this.showError(
            'All questions for this paper have already been entered.'
          )
          return
        }

        if (isEditing) {
          // Update question at original position
          const index = this.editingQuestionIndex
          const existingQuestion = this.questions[index]

          const updatedQuestion = {
            ...this.buildQuestionObject(index + 1),
            temp_id: existingQuestion.temp_id,
            id: existingQuestion.id,
            question_number: existingQuestion.question_number
          }

          this.$set(this.questions, index, updatedQuestion)
        } else {
          // Add new question
          const question = this.buildQuestionObject(
            this.questions.length + 1
          )

          this.questions.push(question)
        }

        this.editingQuestionIndex = null

        this.clearCurrentQuestion()

        this.questions.forEach((question, index) => {
          question.question_number = index + 1
        })
      }

      if (this.questions.length === 0) {
        this.showError('Please enter at least one question.')
        return
      }

      await this.submitPastPaper()
    },

    // =====================================================
    // SUBMIT COMPLETE PAST PAPER
    // =====================================================
    async submitPastPaper () {
      if (this.saving) {
        return
      }

      if (!this.validatePaper()) {
        return
      }

      if (!this.questions.length) {
        this.showError('Please enter at least one question.')
        return
      }

      this.saving = true

      try {
        const payload = {
          // School: grade_id + subject_id
          // Government: government_exam_subject_id
          grade_id: this.isGovGrade
            ? null
            : Number(this.paper.grade_id),

          subject_id: this.isGovGrade
            ? null
            : Number(this.paper.subject_id),

          government_exam_subject_id: this.isGovGrade
            ? Number(this.paper.government_exam_subject_id)
            : null,

          al_stream: this.isAlGrade && !this.isGovGrade
            ? this.paper.al_stream
            : null,

          year: Number(this.paper.year),

          medium: this.paper.medium,

          title: this.paper.title.trim(),

          paper_number: this.paper.paper_number
            ? Number(this.paper.paper_number)
            : null,

          total_questions: Number(this.paper.total_questions),

          time_limit_minutes: Number(
            this.paper.time_limit_minutes
          ),

          questions: this.questions.map((question, index) => ({
            question_number: index + 1,

            question_text: question.question_text.trim(),

            // Original R2 URL only — never send admin_preview_url
            image_url: question.image_url || null,

            correct_answer: question.correct_answer,

            difficulty: question.difficulty || 'medium',

            explanation: question.explanation
              ? question.explanation.trim()
              : null,

            options: Object.fromEntries(
              this.optionKeys.map(key => [
                key,
                question.options[key].trim()
              ])
            )
          }))
        }

        let response

        if (this.editMode) {
          response = await this.$axios.put(
            `/admin/past-papers/${this.editingPaperId}`,
            payload
          )
        } else {
          response = await this.$axios.post(
            '/admin/past-papers',
            payload
          )
        }

        const data = response.data

        if (!data.success) {
          throw new Error(
            data.message || 'Unable to save past paper.'
          )
        }

        this.showSuccess(
          this.editMode
            ? 'Past paper updated successfully.'
            : 'Past paper saved successfully.'
        )

        setTimeout(() => {
          this.$router.push('/questions/past-paper-quizes')
        }, 700)
      } catch (error) {
        this.handleApiError(
          error,
          'Unable to save past paper.'
        )
      } finally {
        this.saving = false
      }
    },

    // =====================================================
    // CLEAR CURRENT QUESTION
    // =====================================================
    clearCurrentQuestion () {
      this.editingQuestionIndex = null

      this.currentQuestion = {
        question_text: '',
        image_url: null,
        image_preview_url: null,

        options: {
          A: '',
          B: '',
          C: '',
          D: '',
          E: ''
        },

        correct_answer: '',
        difficulty: 'medium',
        explanation: ''
      }

      this.resetImageInput()
    },

    // =====================================================
    // REMOVE ENTERED QUESTION
    // =====================================================
    removeQuestion (index) {
      this.questions.splice(index, 1)

      this.questions.forEach((question, questionIndex) => {
        question.question_number = questionIndex + 1
      })

      this.showSuccess('Question removed.')
    },

    // =====================================================
    // DIFFICULTY CLASS
    // =====================================================
    getDifficultyClass (difficulty) {
      switch (difficulty) {
        case 'easy':
          return 'chip-green'

        case 'medium':
          return 'chip-amber'

        case 'hard':
          return 'chip-red'

        default:
          return 'chip-neutral'
      }
    },

    // =====================================================
    // API ERROR HANDLER
    // =====================================================
    handleApiError (error, fallbackMessage) {
      console.error('Past Paper API Error:', error)

      if (error.response && error.response.data) {
        const responseData = error.response.data

        if (responseData.errors) {
          const firstError = Object.values(
            responseData.errors
          )[0]

          if (Array.isArray(firstError) && firstError.length) {
            this.showError(firstError[0])
            return
          }
        }

        if (responseData.message) {
          this.showError(responseData.message)
          return
        }
      }

      this.showError(fallbackMessage)
    },

    // =====================================================
    // SUCCESS / ERROR MESSAGES
    // =====================================================
    showSuccess (message) {
      this.toast('success', message)
    },

    showError (message) {
      this.toast('error', message)
    },

    /**
     * Uses $toast when it is installed, otherwise a snackbar.
     */
    toast (type, message) {
      if (this.$toast && typeof this.$toast[type] === 'function') {
        this.$toast[type](message)
        return
      }

      this.snackbarMessage = message
      this.snackbarColor = type === 'error' ? 'error' : 'success'
      this.snackbar = true
    }
  }
}
</script>

<style scoped>
/* ---------- Header ---------- */
.page-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.page-title {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 26px;
  margin: 0;
}
.page-subtitle { color: var(--ql-muted); font-size: 14px; line-height: 1.5; max-width: 640px; margin: 6px 0 0; }
.head-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.ghost-btn {
  color: var(--ql-text-2) !important;
  border-color: var(--ql-border-strong) !important;
  letter-spacing: 0;
  text-transform: none;
  font-weight: 600;
}
.loading-text { color: var(--ql-muted); font-size: 13px; font-weight: 600; }

.panel-card {
  box-shadow: var(--ql-shadow) !important;
  background: var(--ql-surface) !important;
  border: 1px solid var(--ql-border);
  border-radius: 14px;
}

/* ---------- Card headings ---------- */
.card-head { display: flex; align-items: center; gap: 12px; padding: 16px 20px; }
.card-head--compact { padding: 14px 16px; border-bottom: 1px solid var(--ql-row-line); }
.card-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 10px;
}
.card-icon .v-icon { color: inherit !important; }
.card-icon.cyan   { background: var(--ql-accent-soft); color: var(--ql-accent); }
.card-icon.violet { background: var(--ql-violet-soft); color: var(--ql-violet-text); }
.card-title { color: var(--ql-text); font-family: 'Sora', 'Poppins', sans-serif; font-weight: 600; font-size: 16px; }
.card-sub { color: var(--ql-muted); font-size: 12.5px; margin-top: 2px; }
.group-title { color: var(--ql-text-2); font-size: 13px; font-weight: 700; margin: 4px 0 10px; }
.number-chip { background: var(--ql-violet-soft) !important; color: var(--ql-violet-text) !important; font-weight: 700; }
.edit-banner { background: var(--ql-blue-soft) !important; }

/* ---------- Fields ---------- */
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
.dark-field ::v-deep .v-text-field__suffix { color: var(--ql-muted) !important; }
.dark-field ::v-deep .v-messages { color: var(--ql-muted) !important; }

::v-deep .v-menu__content .v-list { background: var(--ql-surface-solid) !important; }
::v-deep .v-menu__content .v-list-item__title { color: var(--ql-text-2) !important; }
::v-deep .v-menu__content .v-list-item--active { background: var(--ql-accent-soft) !important; }
::v-deep .v-menu__content .v-list-item:hover { background: var(--ql-hover) !important; }

.field-label { color: var(--ql-text-2); font-size: 13px; font-weight: 700; margin-bottom: 8px; }
.required { color: var(--ql-red); }
.optional { color: var(--ql-faint); font-size: 11.5px; font-weight: 500; margin-left: 6px; }
.section-hint { color: var(--ql-muted); font-size: 12.5px; margin: 2px 0 12px; }

/* ---------- Image ---------- */
.question-image-upload {
  min-height: 130px;
  border: 1px dashed var(--ql-border-strong);
  border-radius: 12px;
  background: var(--ql-subtle);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.question-image-upload:hover,
.question-image-upload:focus-visible { border-color: var(--ql-accent); background: var(--ql-hover); outline: none; }
.upload-title { color: var(--ql-text-2); font-size: 14px; font-weight: 600; margin-top: 6px; }
.upload-subtitle { color: var(--ql-faint); font-size: 12px; margin-top: 2px; }

.question-image-preview {
  position: relative;
  width: 100%;
  max-width: 520px;
  border-radius: 12px;
  overflow: hidden;
  background: var(--ql-field-bg);
  border: 1px solid var(--ql-border-strong);
}
.question-image-preview img { display: block; width: 100%; max-height: 320px; object-fit: contain; }
.remove-image-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  background: rgba(15, 23, 42, 0.85) !important;
  color: #FFFFFF !important;
}
.image-upload-progress { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
.image-upload-progress span { color: var(--ql-muted); font-size: 12px; }

/* ---------- Options ---------- */
.correct-status { display: inline-flex; align-items: center; gap: 5px; color: var(--ql-amber-text); font-size: 12.5px; font-weight: 600; }
.correct-status .v-icon { color: inherit !important; }
.correct-status.is-set { color: var(--ql-green-text); }

.option-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border: 1px solid transparent;
  border-radius: 10px;
}
.option-row--correct { border-color: var(--ql-green-border); background: var(--ql-green-faint); }
.option-row .dark-field { flex: 1; }
.option-letter {
  flex: 0 0 34px;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 50%;
  background: var(--ql-neutral-soft);
  color: var(--ql-text-2);
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease;
}
.option-letter:hover { background: var(--ql-green-soft); }
.option-letter.is-correct { background: var(--ql-green); color: var(--ql-on-accent); }
.option-letter:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }

/* ---------- Actions ---------- */
.question-actions { border-top: 1px solid var(--ql-border); padding: 14px 20px; flex-wrap: wrap; gap: 8px; }
.clear-btn { color: var(--ql-muted) !important; text-transform: none; letter-spacing: 0; }
.save-finish-btn {
  color: var(--ql-text-2) !important;
  border-color: var(--ql-border-strong) !important;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}
.save-next-btn {
  background: linear-gradient(90deg, var(--ql-grad-a), var(--ql-grad-b)) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  text-transform: none;
  letter-spacing: 0;
}

/* ---------- Sidebar ---------- */
.sidebar { position: sticky; top: 16px; }
@media (max-width: 1263px) { .sidebar { position: static; } }

.progress-label { color: var(--ql-muted); font-size: 12px; font-weight: 600; }
.progress-count { color: var(--ql-text); font-family: 'Sora', 'Poppins', sans-serif; font-size: 24px; font-weight: 700; }
.progress-count span { color: var(--ql-faint); font-size: 16px; font-weight: 600; }
.progress-chip,
.count-chip { background: var(--ql-accent-soft) !important; color: var(--ql-accent) !important; font-weight: 700; }

.entered-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 28px 20px;
  text-align: center;
  color: var(--ql-faint);
  font-size: 13px;
}
.entered-list { max-height: 52vh; overflow-y: auto; }
.entered-question {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  padding: 4px 8px 4px 4px;
  border-bottom: 1px solid var(--ql-row-line);
  border-left: 3px solid transparent;
}
.entered-question:last-child { border-bottom: 0; }
.entered-question.is-editing { background: var(--ql-accent-soft); border-left-color: var(--ql-accent); }
.entered-main {
  flex: 1;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 8px;
  border: 0;
  background: transparent;
  text-align: left;
  font-family: inherit;
  cursor: pointer;
  border-radius: 8px;
  min-width: 0;
}
.entered-main:hover { background: var(--ql-hover); }
.entered-main:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: -2px; }
.entered-number {
  flex: 0 0 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: var(--ql-violet-soft);
  color: var(--ql-violet-text);
  font-size: 12px;
  font-weight: 700;
}
.entered-body { display: flex; flex-direction: column; min-width: 0; }
.entered-text {
  color: var(--ql-text-2);
  font-size: 13.5px;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.entered-meta { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
.meta-pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  text-transform: capitalize;
}
.meta-pill.answer { background: var(--ql-accent-soft); color: var(--ql-accent); }
.meta-pill.image { background: var(--ql-violet-soft); color: var(--ql-violet-text); }
.meta-pill .v-icon { color: inherit !important; }
.chip-green   { background: var(--ql-green-soft); color: var(--ql-green-text); }
.chip-amber   { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.chip-red     { background: var(--ql-red-soft); color: var(--ql-red); }
.chip-neutral { background: var(--ql-neutral-soft); color: var(--ql-text-2); }

.remove-question-btn { margin-top: 8px; color: var(--ql-faint) !important; }
.remove-question-btn:hover { color: var(--ql-red) !important; background: var(--ql-red-faint); }
.v-btn:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }
</style>
