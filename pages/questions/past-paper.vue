<template>
  <div class="past-paper-page">
    <!-- =========================
         PAGE HEADER
    ========================== -->
    <div class="d-flex flex-wrap align-center justify-space-between mb-6">
      <div>
        <h1 class="page-title">
          {{ editMode ? 'Edit Past Paper' : 'Past Paper Entry' }}
        </h1>

        <p class="page-subtitle">
          {{
            editMode
              ? 'Edit the manually entered past paper, questions and answers.'
              : 'Manually enter MCQs and answers from a past paper.'
          }}
        </p>
      </div>

      <div class="d-flex align-center">
        <v-btn
          outlined
          class="view-papers-btn mr-3"
          @click="$router.push('/questions/past-paper-quizes')"
        >
          <v-icon left size="18">
            mdi-file-document-multiple-outline
          </v-icon>

          View Past Papers
        </v-btn>

        <v-btn
          outlined
          class="back-btn"
          @click="$router.push('/questions')"
        >
          <v-icon left size="18">
            mdi-arrow-left
          </v-icon>

          Question Bank
        </v-btn>
      </div>
    </div>

    <!-- =========================
         LOADING STATE
    ========================== -->
    <v-card
      v-if="loadingPaper"
      class="panel-card mb-6"
      flat
    >
      <v-card-text class="text-center py-10">
        <v-progress-circular
          indeterminate
          color="#22D3EE"
          size="42"
        />

        <div class="loading-text mt-4">
          Loading past paper...
        </div>
      </v-card-text>
    </v-card>

    <template v-else>
      <!-- =========================
           PAST PAPER INFORMATION
      ========================== -->
      <v-card
        class="panel-card mb-6"
        flat
      >
        <v-card-title class="panel-title">
          <v-icon
            left
            color="#22D3EE"
            size="22"
          >
            mdi-file-document-outline
          </v-icon>

          Past Paper Information
        </v-card-title>

        <v-card-text>
          <v-row>
            <!-- Grade -->
            <v-col
              cols="12"
              md="3"
            >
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
            <v-col
              v-if="isAlGrade && !isGovGrade"
              cols="12"
              md="3"
            >
              <v-select
                v-model="paper.al_stream"
                :items="streamOptions"
                item-text="text"
                item-value="value"
                label="A/L Stream"
                outlined
                dense
                hide-details
                class="dark-field"
              >
                <template #prepend-inner>
                  <v-icon
                    small
                    color="#8B5CF6"
                    class="mr-1"
                  >
                    mdi-source-branch
                  </v-icon>
                </template>
              </v-select>
            </v-col>

            <!-- Government Exam Type -->
            <v-col
              v-if="isGovGrade"
              cols="12"
              md="3"
            >
              <v-select
                v-model="paper.government_exam_id"
                :items="governmentExams"
                item-text="name"
                item-value="id"
                label="Government Exam Type"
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
            <v-col
              v-if="isGovGrade"
              cols="12"
              md="3"
            >
              <v-select
                v-model="paper.government_exam_subject_id"
                :items="governmentExamSubjects"
                item-text="name"
                item-value="id"
                label="Government Exam Subject"
                placeholder="Select exam subject"
                outlined
                dense
                hide-details
                class="dark-field"
                :loading="loadingGovernmentSubjects"
                :disabled="
                  !paper.government_exam_id ||
                    loadingGovernmentSubjects
                "
              />
            </v-col>

            <!-- Normal School Subject -->
            <v-col
              v-if="paper.grade_id && !isGovGrade"
              cols="12"
              md="3"
            >
              <v-select
                v-model="paper.subject_id"
                :items="filteredSubjects"
                item-text="name"
                item-value="id"
                label="Subject"
                outlined
                dense
                hide-details
                class="dark-field"
                :loading="loadingSubjects"
                :disabled="!canSelectSubject"
                :hint="subjectHint"
                :persistent-hint="!canSelectSubject"
              />
            </v-col>

            <!-- Year -->
            <v-col
              cols="12"
              md="3"
            >
              <v-select
                v-model="paper.year"
                :items="years"
                label="Paper Year"
                outlined
                dense
                hide-details
                class="dark-field"
              />
            </v-col>

            <!-- Medium -->
            <v-col
              cols="12"
              :md="isAlGrade && !isGovGrade ? 4 : 3"
            >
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

            <!-- Paper Name -->
            <v-col
              cols="12"
              :md="isAlGrade && !isGovGrade ? 8 : 9"
            >
              <v-text-field
                v-model="paper.title"
                label="Paper Name"
                placeholder="Example: GCE O/L Mathematics 2024"
                outlined
                dense
                hide-details
                class="dark-field"
              />
            </v-col>

            <!-- Paper Number -->
            <v-col
              cols="12"
              md="3"
            >
              <v-text-field
                v-model.number="paper.paper_number"
                type="number"
                label="Paper Number"
                placeholder="Example: 1"
                outlined
                dense
                hide-details
                class="dark-field"
                min="1"
              />
            </v-col>

            <!-- Total Questions -->
            <v-col
              cols="12"
              md="3"
            >
              <v-text-field
                v-model.number="paper.total_questions"
                type="number"
                label="Total Questions in Paper"
                placeholder="Example: 40"
                outlined
                dense
                hide-details
                class="dark-field"
                min="1"
              />
            </v-col>

            <!-- Time Limit -->
            <v-col
              cols="12"
              md="3"
            >
              <v-text-field
                v-model.number="paper.time_limit_minutes"
                type="number"
                label="Time Limit (Minutes)"
                placeholder="Example: 60"
                outlined
                dense
                hide-details
                class="dark-field"
                min="1"
                max="600"
                suffix="Minutes"
              >
                <template #prepend-inner>
                  <v-icon
                    small
                    color="#22D3EE"
                    class="mr-1"
                  >
                    mdi-clock-time-four-outline
                  </v-icon>
                </template>
              </v-text-field>
            </v-col>
          </v-row>
        </v-card-text>
      </v-card>

      <!-- =========================
           PROGRESS
      ========================== -->
      <v-card
        class="progress-card mb-6"
        flat
      >
        <v-card-text>
          <div class="d-flex align-center justify-space-between mb-2">
            <div>
              <div class="progress-label">
                Questions Entered
              </div>

              <div class="progress-count">
                {{ questions.length }}

                <span v-if="paper.total_questions">
                  / {{ paper.total_questions }}
                </span>
              </div>
            </div>

            <v-chip
              small
              class="progress-chip"
            >
              {{ progressPercentage }}%
            </v-chip>
          </div>

          <v-progress-linear
            :value="progressPercentage"
            height="7"
            rounded
            class="question-progress"
          />
        </v-card-text>
      </v-card>

      <!-- =========================
           QUESTION ENTRY
      ========================== -->
      <v-card
        class="panel-card"
        flat
      >
        <v-card-title class="panel-title d-flex align-center">
          <div>
            <v-icon
              left
              color="#8B5CF6"
              size="22"
            >
              mdi-help-circle-outline
            </v-icon>

            Question {{ currentQuestionNumber }}
          </div>

          <v-spacer />

          <v-chip
            small
            class="question-number-chip"
          >
            {{ currentQuestionNumber }}
          </v-chip>
        </v-card-title>

        <v-card-text>
          <!-- =========================
               QUESTION TEXT
          ========================== -->
          <div class="field-label">
            Question
            <span class="required">*</span>
          </div>

          <v-textarea
            v-model="currentQuestion.question_text"
            outlined
            rows="4"
            auto-grow
            placeholder="Enter the question here..."
            class="dark-field question-textarea"
            hide-details
          />

          <!-- =========================
               QUESTION IMAGE
          ========================== -->
          <div class="field-label image-field-label">
            Question Image
            <span class="optional">
              Optional
            </span>
          </div>

          <div class="question-image-section">
            <!-- Image Preview -->
            <div
              v-if="currentQuestion.image_preview_url || currentQuestion.image_url"
              class="question-image-preview"
            >
              <img
                :src="currentQuestion.image_preview_url || currentQuestion.image_url"
                alt="Question image"
                @error="handleImagePreviewError"
              >

              <div class="image-preview-actions">
                <v-btn
                  small
                  icon
                  class="remove-image-btn"
                  @click="removeQuestionImage"
                >
                  <v-icon size="20">
                    mdi-close
                  </v-icon>
                </v-btn>
              </div>
            </div>

            <!-- Upload Area -->
            <div
              v-else
              class="question-image-upload"
              @click="openImagePicker"
            >
              <v-icon
                size="34"
                color="#22D3EE"
              >
                mdi-cloud-upload-outline
              </v-icon>

              <div class="upload-title">
                Upload Question Image
              </div>

              <div class="upload-subtitle">
                JPG, JPEG, PNG or WEBP · Maximum 5MB
              </div>

              <v-btn
                small
                outlined
                class="upload-image-btn mt-3"
                :loading="uploadingImage"
                @click.stop="openImagePicker"
              >
                <v-icon left size="17">
                  mdi-image-plus-outline
                </v-icon>

                Choose Image
              </v-btn>
            </div>

            <input
              ref="questionImageInput"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              class="d-none"
              @change="handleImageSelected"
            >
          </div>

          <!-- Upload Progress -->
          <div
            v-if="uploadingImage"
            class="image-upload-progress"
          >
            <v-progress-linear
              indeterminate
              height="4"
              rounded
            />

            <span>
              Uploading image to Cloudflare R2...
            </span>
          </div>

          <!-- =========================
               OPTIONS
          ========================== -->
          <div class="options-heading">
            Options
            <span class="required">*</span>
          </div>

          <v-row>
            <v-col
              v-for="key in optionKeys"
              :key="key"
              cols="12"
              md="6"
            >
              <div class="option-wrapper">
                <div class="option-label">
                  <span class="option-letter">{{ key }}</span>
                  <span>Option {{ key }}</span>
                </div>

                <v-text-field
                  v-model="currentQuestion.options[key]"
                  outlined
                  dense
                  :placeholder="`Enter option ${key}`"
                  class="dark-field"
                  hide-details
                />
              </div>
            </v-col>
          </v-row>

          <!-- =========================
               CORRECT ANSWER + DIFFICULTY
          ========================== -->
          <v-row class="mt-2">
            <!-- Correct Answer -->
            <v-col cols="12" md="4">
              <div class="field-label">
                Correct Answer
                <span class="required">*</span>
              </div>

              <v-select
                v-model="currentQuestion.correct_answer"
                :items="answerOptions"
                outlined
                dense
                placeholder="Select correct answer"
                class="dark-field"
                hide-details
              >
                <template #selection="{ item }">
                  <div class="d-flex align-center">
                    <span class="answer-badge">{{ item }}</span>
                    <span class="ml-2">Option {{ item }}</span>
                  </div>
                </template>

                <template #item="{ item }">
                  <div class="d-flex align-center">
                    <span class="answer-badge">{{ item }}</span>
                    <span class="ml-2">Option {{ item }}</span>
                  </div>
                </template>
              </v-select>
            </v-col>

            <!-- Difficulty -->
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

          <!-- =========================
               EXPLANATION
          ========================== -->
          <div class="field-label explanation-label">
            Explanation
            <span class="optional">Optional</span>
          </div>

          <v-textarea
            v-model="currentQuestion.explanation"
            outlined
            rows="3"
            auto-grow
            placeholder="Enter an explanation for the correct answer..."
            class="dark-field"
            hide-details
          />
        </v-card-text>

        <!-- =========================
             ACTIONS
        ========================== -->
        <v-card-actions class="question-actions">
          <v-btn
            text
            class="clear-btn"
            :disabled="saving || uploadingImage"
            @click="clearCurrentQuestion"
          >
            <v-icon left size="18">
              mdi-refresh
            </v-icon>
            Clear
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
            Save & Finish
          </v-btn>

          <v-btn
            class="save-next-btn"
            :loading="saving"
            :disabled="uploadingImage"
            @click="saveAndNext"
          >
            <v-icon left size="18">
              mdi-arrow-right
            </v-icon>
            Save & Add Next
          </v-btn>
        </v-card-actions>
      </v-card>

      <!-- =========================
           ENTERED QUESTIONS
      ========================== -->
      <v-card
        v-if="questions.length > 0"
        class="panel-card mt-6"
        flat
      >
        <v-card-title class="panel-title">
          <v-icon left color="#22D3EE" size="22">
            mdi-format-list-numbered
          </v-icon>

          Entered Questions

          <v-spacer />

          <v-chip small class="count-chip">
            {{ questions.length }} Questions
          </v-chip>
        </v-card-title>

        <v-card-text class="pa-0">
          <div
            v-for="(question, index) in questions"
            :key="question.temp_id"
            class="entered-question"
          >
            <div class="entered-question-number">
              {{ index + 1 }}
            </div>

            <div class="entered-question-content">
              <div class="entered-question-text">
                {{ question.question_text }}
              </div>

              <div class="entered-question-meta">
                <v-chip
                  v-if="question.image_url"
                  x-small
                  class="image-chip"
                >
                  <v-icon left size="13">
                    mdi-image-outline
                  </v-icon>
                  Image
                </v-chip>

                <v-chip x-small class="answer-chip">
                  Answer: {{ question.correct_answer }}
                </v-chip>

                <v-chip
                  x-small
                  :class="getDifficultyClass(question.difficulty)"
                >
                  {{ question.difficulty }}
                </v-chip>
              </div>
            </div>

            <v-btn
              icon
              small
              class="edit-question-btn"
              :disabled="saving"
              @click="editQuestion(index)"
            >
              <v-icon size="18">
                mdi-pencil-outline
              </v-icon>
            </v-btn>

            <v-btn
              icon
              small
              class="remove-question-btn"
              :disabled="saving"
              @click="removeQuestion(index)"
            >
              <v-icon size="18">
                mdi-delete-outline
              </v-icon>
            </v-btn>
          </div>
        </v-card-text>
      </v-card>
    </template>
  </div>
</template>

<script>
export default {
  middleware: 'auth',

  data () {
    return {
      saving: false,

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

      if (typeof window !== 'undefined') {
        window.scrollTo({
          top: 0,
          behavior: 'smooth'
        })
      }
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
    // SUCCESS MESSAGE
    // =====================================================
    showSuccess (message) {
      if (this.$toast) {
        this.$toast.success(message)
      } else {
        alert(message)
      }
    },

    // =====================================================
    // ERROR MESSAGE
    // =====================================================
    showError (message) {
      if (this.$toast) {
        this.$toast.error(message)
      } else {
        alert(message)
      }
    }
  }
}
</script>

<style scoped>
.past-paper-page {
  padding-bottom: 40px;
}

.page-title {
  font-size: 28px;
  font-weight: 800;
  color: #ffffff;
  margin-bottom: 6px;
}

.page-subtitle {
  color: #94a3b8;
  margin: 0;
  font-size: 14px;
}

.panel-card,
.progress-card {
  background: #111827 !important;
  border: 1px solid #1f2937 !important;
  border-radius: 14px !important;
}

.panel-title {
  color: #f8fafc;
  font-size: 17px;
  font-weight: 700;
  border-bottom: 1px solid #1f2937;
}

.back-btn {
  border-color: #334155 !important;
  color: #cbd5e1 !important;
}

.view-papers-btn {
  border-color: #22d3ee !important;
  color: #22d3ee !important;
}

.dark-field >>> .v-input__slot {
  background: #0f172a !important;
}

.dark-field >>> fieldset {
  border-color: #334155 !important;
}

.dark-field >>> input,
.dark-field >>> textarea {
  color: #f8fafc !important;
}

.dark-field >>> label {
  color: #94a3b8 !important;
}

.field-label,
.options-heading {
  color: #cbd5e1;
  font-size: 13px;
  font-weight: 700;
  margin-bottom: 8px;
}

.required {
  color: #ef4444;
}

.optional {
  color: #64748b;
  font-size: 11px;
  font-weight: 500;
  margin-left: 5px;
}

.explanation-label {
  margin-top: 18px;
}

.image-field-label {
  margin-top: 20px;
}

.progress-label {
  color: #94a3b8;
  font-size: 12px;
  font-weight: 600;
}

.progress-count {
  color: #f8fafc;
  font-size: 24px;
  font-weight: 800;
}

.progress-chip,
.count-chip {
  background: rgba(34, 211, 238, 0.12) !important;
  color: #22d3ee !important;
}

.question-progress >>> .v-progress-linear__background {
  background-color: #1e293b !important;
}

.question-number-chip {
  background: rgba(139, 92, 246, 0.14) !important;
  color: #a78bfa !important;
}

.option-wrapper {
  margin-bottom: 8px;
}

.option-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #cbd5e1;
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 7px;
}

.option-letter,
.answer-badge {
  width: 27px;
  height: 27px;
  border-radius: 7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #1e293b;
  color: #22d3ee;
  font-size: 12px;
  font-weight: 800;
}

.answer-badge {
  background: rgba(34, 211, 238, 0.12);
  color: #22d3ee;
}

.question-image-section {
  margin-bottom: 22px;
}

.question-image-upload {
  min-height: 170px;
  border: 1px dashed #334155;
  border-radius: 12px;
  background: #0f172a;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: border-color 0.2s ease;
}

.question-image-upload:hover {
  border-color: #22d3ee;
}

.upload-title {
  color: #e2e8f0;
  font-size: 14px;
  font-weight: 700;
  margin-top: 8px;
}

.upload-subtitle {
  color: #64748b;
  font-size: 11px;
  margin-top: 4px;
}

.upload-image-btn {
  border-color: #334155 !important;
  color: #22d3ee !important;
}

.question-image-preview {
  position: relative;
  width: 100%;
  max-width: 520px;
  border-radius: 12px;
  overflow: hidden;
  background: #0f172a;
  border: 1px solid #334155;
}

.question-image-preview img {
  display: block;
  width: 100%;
  max-height: 320px;
  object-fit: contain;
}

.image-preview-actions {
  position: absolute;
  top: 8px;
  right: 8px;
}

.remove-image-btn {
  background: rgba(15, 23, 42, 0.85) !important;
  color: #f87171 !important;
}

.image-upload-progress {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: -12px;
  margin-bottom: 18px;
}

.image-upload-progress span {
  color: #64748b;
  font-size: 11px;
}

.question-actions {
  border-top: 1px solid #1f2937;
  padding: 16px 20px;
}

.clear-btn {
  color: #94a3b8 !important;
}

.save-finish-btn {
  border-color: #334155 !important;
  color: #cbd5e1 !important;
}

.save-next-btn {
  background: #22d3ee !important;
  color: #082f49 !important;
  font-weight: 700;
}

.entered-question {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 16px 20px;
  border-bottom: 1px solid #1f2937;
}

.entered-question:last-child {
  border-bottom: none;
}

.entered-question-number {
  min-width: 32px;
  height: 32px;
  border-radius: 8px;
  background: rgba(139, 92, 246, 0.14);
  color: #a78bfa;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 800;
}

.entered-question-content {
  flex: 1;
  min-width: 0;
}

.entered-question-text {
  color: #e2e8f0;
  font-size: 14px;
  line-height: 1.5;
  margin-bottom: 8px;
}

.entered-question-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.answer-chip {
  background: rgba(34, 211, 238, 0.1) !important;
  color: #22d3ee !important;
}

.image-chip {
  background: rgba(139, 92, 246, 0.12) !important;
  color: #a78bfa !important;
}

.chip-green {
  background: rgba(34, 197, 94, 0.12) !important;
  color: #4ade80 !important;
}

.chip-amber {
  background: rgba(245, 158, 11, 0.12) !important;
  color: #fbbf24 !important;
}

.chip-red {
  background: rgba(239, 68, 68, 0.12) !important;
  color: #f87171 !important;
}

.chip-neutral {
  background: #1e293b !important;
  color: #94a3b8 !important;
}

.remove-question-btn {
  color: #64748b !important;
}

.remove-question-btn:hover {
  color: #f87171 !important;
}

.edit-question-btn {
  color: #64748b !important;
}

.edit-question-btn:hover {
  color: #22d3ee !important;
}

.loading-text {
  color: #94a3b8;
  font-size: 13px;
  font-weight: 600;
}
</style>
