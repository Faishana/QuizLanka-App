<template>
  <div class="quiz-entry-page">
    <!-- =========================
         PAGE HEADER
    ========================== -->
    <div class="page-header">
      <div>
        <h1 class="page-title">
          {{ editMode ? 'Edit Quiz' : 'Quiz Entry' }}
        </h1>
        <p class="page-subtitle">
          {{
            editMode
              ? 'Edit the quiz, questions and options.'
              : 'Create a general quiz by entering its questions manually.'
          }}
        </p>
      </div>

      <div class="header-actions">
        <v-btn
          outlined
          class="header-btn header-btn--accent"
          @click="$router.push('/questions/manual-quizzes')"
        >
          <v-icon left size="18">
            mdi-file-document-edit-outline
          </v-icon>
          Manual Quizzes
        </v-btn>

        <v-btn
          outlined
          class="header-btn"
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
    <v-card v-if="loadingQuiz" class="panel-card mb-6" flat>
      <v-card-text class="text-center py-10">
        <v-progress-circular
          indeterminate
          color="#22D3EE"
          size="42"
        />
        <div class="loading-text mt-4">
          Loading quiz...
        </div>
      </v-card-text>
    </v-card>

    <v-row v-else>
      <!-- =========================================================
           MAIN COLUMN
      ========================================================== -->
      <v-col cols="12" lg="8">
        <!-- ================= QUIZ DETAILS ================= -->
        <v-card class="panel-card mb-6" flat>
          <v-card-title class="panel-title">
            <v-icon left color="#22D3EE" size="22">
              mdi-clipboard-text-outline
            </v-icon>
            Quiz Details
          </v-card-title>

          <v-card-text class="pt-5">
            <v-row>
              <v-col cols="12" md="8">
                <v-text-field
                  v-model="quiz.title"
                  label="Quiz title"
                  placeholder="Example: Chemical Bonding Practice Quiz"
                  outlined
                  dense
                  hide-details
                  class="dark-field"
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-text-field
                  v-model="quiz.topic"
                  label="Topic (optional)"
                  placeholder="Example: Chemical Bonding"
                  outlined
                  dense
                  hide-details
                  class="dark-field"
                />
              </v-col>

              <!-- Grade -->
              <v-col cols="12" md="3">
                <v-select
                  v-model="quiz.grade_id"
                  :items="grades"
                  item-text="name"
                  item-value="id"
                  label="Grade"
                  outlined
                  dense
                  hide-details
                  class="dark-field"
                  :loading="loadingGrades"
                  :disabled="loadingGrades"
                />
              </v-col>

              <!-- A/L Stream -->
              <v-col v-if="isAlGrade && !isGovGrade" cols="12" md="3">
                <v-select
                  v-model="quiz.al_stream"
                  :items="streamOptions"
                  item-text="text"
                  item-value="value"
                  label="A/L Stream"
                  placeholder="Select A/L stream"
                  outlined
                  dense
                  hide-details
                  class="dark-field"
                />
              </v-col>

              <!-- Government Exam Type -->
              <v-col v-if="isGovGrade" cols="12" md="4">
                <v-select
                  v-model="quiz.government_exam_id"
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
              <v-col v-if="isGovGrade" cols="12" md="5">
                <v-select
                  v-model="quiz.government_exam_subject_id"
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
                  :disabled="!quiz.government_exam_id || loadingGovernmentSubjects"
                />
              </v-col>

              <!-- Normal School Subject -->
              <v-col
                v-if="quiz.grade_id && !isGovGrade"
                cols="12"
                :md="isAlGrade ? 3 : 5"
              >
                <v-select
                  v-model="quiz.subject_id"
                  :items="filteredSubjects"
                  item-text="name"
                  item-value="id"
                  label="Subject"
                  placeholder="Select subject"
                  outlined
                  dense
                  class="dark-field"
                  :disabled="!canSelectSubject || loadingSubjects"
                  :loading="loadingSubjects"
                  :hint="subjectHint"
                  :persistent-hint="Boolean(subjectHint)"
                  :hide-details="!subjectHint"
                  no-data-text="No subjects available for this stream"
                />
              </v-col>

              <!-- Term Selection -->
              <v-col
                v-if="quiz.grade_id && quiz.subject_id && !isGovGrade"
                cols="12"
                :md="isAlGrade ? 3 : 4"
              >
                <v-select
                  v-model="quiz.exam_term_id"
                  :items="terms"
                  item-text="name"
                  item-value="id"
                  label="Select Term"
                  placeholder="Choose Term"
                  outlined
                  dense
                  hide-details
                  class="dark-field"
                  :loading="loadingTerms"
                  :disabled="loadingTerms || !terms.length"
                  no-data-text="No terms available"
                />
              </v-col>

              <!-- Lesson Selection -->
              <v-col
                v-if="quiz.exam_term_id && !isGovGrade"
                cols="12"
                :md="isAlGrade ? 3 : 5"
              >
                <v-select
                  v-model="quiz.lesson_id"
                  :items="lessons"
                  item-text="title"
                  item-value="id"
                  label="Select Lesson"
                  placeholder="Choose Lesson"
                  outlined
                  dense
                  hide-details
                  class="dark-field"
                  :loading="loadingLessons"
                  :disabled="loadingLessons || !lessons.length"
                  no-data-text="No lessons available for this term"
                />
              </v-col>

              <v-col cols="12" :md="isAlGrade ? 3 : 4">
                <v-select
                  v-model="quiz.medium"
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

              <v-col cols="12" md="4">
                <v-text-field
                  v-model.number="quiz.target_questions"
                  type="number"
                  min="1"
                  label="Planned number of questions"
                  outlined
                  dense
                  hide-details
                  class="dark-field"
                />
              </v-col>

              <v-col cols="12" md="4" class="d-flex align-center">
                <v-switch
                  v-model="quiz.shuffle_questions"
                  label="Shuffle questions"
                  dense
                  hide-details
                  inset
                  class="dark-switch mt-0"
                />
              </v-col>

              <v-col cols="12">
                <v-textarea
                  v-model="quiz.description"
                  label="Description (optional)"
                  placeholder="A short note students see before they start the quiz."
                  outlined
                  dense
                  rows="2"
                  auto-grow
                  hide-details
                  class="dark-field"
                />
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>

        <!-- ================= QUESTION ENTRY ================= -->
        <v-card ref="entryCard" class="panel-card" flat>
          <v-card-title class="panel-title">
            <v-icon left color="#8B5CF6" size="22">
              mdi-help-circle-outline
            </v-icon>

            <span v-if="editingIndex === null">
              Question {{ questions.length + 1 }}
            </span>
            <span v-else>
              Editing question {{ editingIndex + 1 }}
            </span>

            <v-spacer />

            <v-btn
              v-if="editingIndex !== null"
              small
              text
              class="clear-btn"
              @click="cancelEdit"
            >
              Cancel editing
            </v-btn>
          </v-card-title>

          <v-card-text class="pt-5">
            <div class="field-label">
              Question <span class="required">*</span>
            </div>
            <v-textarea
              v-model="current.question_text"
              outlined
              rows="3"
              auto-grow
              placeholder="Type the question here..."
              hide-details
              class="dark-field"
            />

            <div class="field-label mt-5">
              Question image <span class="optional">Optional</span>
            </div>

            <!-- =========================
                 IMAGE PREVIEW (uses preview URL)
            ========================== -->
            <div
              v-if="current.image_preview_url || current.question_image"
              class="question-image-preview"
            >
              <img
                :src="current.image_preview_url || current.question_image"
                alt="Question image"
                class="question-preview-img"
                @error="onImageError"
              >

              <v-btn
                icon
                small
                class="image-remove-btn"
                :disabled="uploadingImage"
                @click="removeImage"
              >
                <v-icon size="20">
                  mdi-close
                </v-icon>
              </v-btn>
            </div>

            <div
              v-else
              class="image-upload"
              :class="{ 'image-upload--disabled': uploadingImage }"
              @click="!uploadingImage && openImagePicker()"
            >
              <v-progress-circular
                v-if="uploadingImage"
                indeterminate
                size="30"
                width="3"
                color="#22D3EE"
              />

              <v-icon
                v-else
                size="30"
                color="#22D3EE"
              >
                mdi-image-plus-outline
              </v-icon>

              <div class="upload-title">
                {{ uploadingImage ? 'Uploading image...' : 'Add an image' }}
              </div>

              <div class="upload-subtitle">
                JPG, PNG or WEBP, up to 5MB
              </div>
            </div>

            <input
              ref="imageInput"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              class="d-none"
              :disabled="uploadingImage"
              @change="onImageSelected"
            >

            <div class="options-head mt-6">
              <div class="field-label mb-0">
                Options <span class="required">*</span>
              </div>
              <div class="options-hint">
                Click a letter to mark the correct answer
              </div>
            </div>

            <div
              v-for="key in optionKeys"
              :key="key"
              class="option-row"
              :class="{ 'option-row--correct': current.correct_answer === key }"
            >
              <button
                type="button"
                class="option-badge"
                :aria-pressed="current.correct_answer === key"
                :title="`Mark ${key} as the correct answer`"
                @click="current.correct_answer = key"
              >
                {{ key }}
              </button>

              <v-text-field
                v-model="current.options[key]"
                outlined
                dense
                hide-details
                :placeholder="`Option ${key}`"
                class="dark-field option-input"
              />

              <v-icon
                v-if="current.correct_answer === key"
                size="20"
                color="#4ADE80"
              >
                mdi-check-circle
              </v-icon>
            </div>

            <div class="field-label mt-6">
              Difficulty
            </div>
            <div class="segmented">
              <button
                v-for="d in difficultyOptions"
                :key="d.value"
                type="button"
                class="segment"
                :class="[`segment--${d.value}`, { 'segment--active': current.difficulty === d.value }]"
                @click="current.difficulty = d.value"
              >
                {{ d.text }}
              </button>
            </div>

            <div class="field-label mt-6">
              Explanation <span class="optional">Optional</span>
            </div>
            <v-textarea
              v-model="current.explanation"
              outlined
              rows="2"
              auto-grow
              placeholder="Why is this the correct answer? Students see this after they answer."
              hide-details
              class="dark-field"
            />
          </v-card-text>

          <v-card-actions class="entry-actions">
            <v-btn text class="clear-btn" @click="resetCurrent">
              <v-icon left size="18">
                mdi-refresh
              </v-icon>
              Clear
            </v-btn>

            <v-spacer />

            <v-btn class="primary-btn" @click="saveQuestion">
              <v-icon left size="18">
                {{ editingIndex === null ? 'mdi-plus' : 'mdi-check' }}
              </v-icon>
              {{ editingIndex === null ? 'Add question' : 'Update question' }}
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>

      <!-- =========================================================
           SIDEBAR
      ========================================================== -->
      <v-col cols="12" lg="4">
        <div class="sidebar">
          <v-card class="panel-card" flat>
            <v-card-text>
              <div class="summary-title">
                {{ quiz.title || 'Untitled quiz' }}
              </div>

              <div class="summary-meta">
                <v-chip v-if="gradeName" x-small class="meta-chip chip-cyan">
                  {{ gradeName }}
                </v-chip>
                <v-chip
                  v-if="isGovGrade && selectedGovernmentExamName"
                  x-small
                  class="meta-chip chip-cyan"
                >
                  {{ selectedGovernmentExamName }}
                </v-chip>
                <v-chip v-if="subjectName" x-small class="meta-chip chip-violet">
                  {{ subjectName }}
                </v-chip>
                <v-chip v-if="termName" x-small class="meta-chip chip-violet">
                  {{ termName }}
                </v-chip>
                <v-chip v-if="lessonName" x-small class="meta-chip chip-violet">
                  {{ lessonName }}
                </v-chip>
                <v-chip v-if="quiz.medium" x-small class="meta-chip chip-green">
                  {{ mediumName }}
                </v-chip>
              </div>

              <div class="progress-row">
                <div class="progress-count">
                  {{ questions.length }}
                  <span v-if="quiz.target_questions">/ {{ quiz.target_questions }}</span>
                  <small>questions</small>
                </div>
                <span class="progress-percent">{{ progressPercentage }}%</span>
              </div>

              <v-progress-linear
                :value="progressPercentage"
                height="6"
                rounded
                color="#22D3EE"
                class="question-progress"
              />
            </v-card-text>

            <div v-if="questions.length" class="entered-list">
              <div
                v-for="(q, index) in questions"
                :key="q.temp_id"
                class="entered-item"
                :class="{ 'entered-item--editing': editingIndex === index }"
              >
                <div class="entered-number">
                  {{ index + 1 }}
                </div>

                <div class="entered-content" @click="editQuestion(index)">
                  <div class="entered-text">
                    {{ q.question_text }}
                  </div>
                  <div class="entered-meta">
                    <span class="answer-tag">Answer {{ q.correct_answer }}</span>
                    <span class="difficulty-dot" :class="`dot--${q.difficulty}`" />
                    <span>{{ capitalize(q.difficulty) }}</span>
                    <v-icon v-if="q.question_image" x-small class="ml-1">
                      mdi-image-outline
                    </v-icon>
                  </div>
                </div>

                <v-menu left offset-y>
                  <template #activator="{ on }">
                    <v-btn icon x-small class="item-menu-btn" v-on="on">
                      <v-icon size="18">
                        mdi-dots-vertical
                      </v-icon>
                    </v-btn>
                  </template>
                  <v-list dense class="action-menu">
                    <v-list-item @click="editQuestion(index)">
                      <v-list-item-icon class="mr-3">
                        <v-icon small color="#A78BFA">
                          mdi-pencil-outline
                        </v-icon>
                      </v-list-item-icon>
                      <v-list-item-title>Edit</v-list-item-title>
                    </v-list-item>
                    <v-list-item @click="duplicateQuestion(index)">
                      <v-list-item-icon class="mr-3">
                        <v-icon small color="#22D3EE">
                          mdi-content-copy
                        </v-icon>
                      </v-list-item-icon>
                      <v-list-item-title>Duplicate</v-list-item-title>
                    </v-list-item>
                    <v-list-item :disabled="index === 0" @click="moveQuestion(index, -1)">
                      <v-list-item-icon class="mr-3">
                        <v-icon small>
                          mdi-arrow-up
                        </v-icon>
                      </v-list-item-icon>
                      <v-list-item-title>Move up</v-list-item-title>
                    </v-list-item>
                    <v-list-item :disabled="index === questions.length - 1" @click="moveQuestion(index, 1)">
                      <v-list-item-icon class="mr-3">
                        <v-icon small>
                          mdi-arrow-down
                        </v-icon>
                      </v-list-item-icon>
                      <v-list-item-title>Move down</v-list-item-title>
                    </v-list-item>
                    <v-list-item @click="removeQuestion(index)">
                      <v-list-item-icon class="mr-3">
                        <v-icon small color="#F87171">
                          mdi-delete-outline
                        </v-icon>
                      </v-list-item-icon>
                      <v-list-item-title>Delete</v-list-item-title>
                    </v-list-item>
                  </v-list>
                </v-menu>
              </div>
            </div>

            <div v-else class="entered-empty">
              Questions you add will appear here.
            </div>

            <div class="sidebar-actions">
              <v-btn
                block
                class="primary-btn"
                :loading="saving"
                @click="saveQuiz"
              >
                <v-icon left size="18">
                  mdi-content-save-outline
                </v-icon>
                {{ editMode ? 'Update quiz' : 'Save quiz' }}
              </v-btn>

              <v-btn
                v-if="editMode"
                block
                text
                class="clear-btn mt-2"
                :disabled="saving"
                @click="cancelEditMode"
              >
                Cancel edit
              </v-btn>

              <v-btn
                v-else
                block
                text
                class="clear-btn mt-2"
                :disabled="saving"
                @click="resetEverything(false)"
              >
                Start over
              </v-btn>
            </div>
          </v-card>
        </div>
      </v-col>
    </v-row>

    <!-- =========================
         SAVED DIALOG
    ========================== -->
    <v-dialog v-model="savedDialog" max-width="460">
      <v-card class="dialog-card">
        <v-card-text class="saved-body">
          <div class="saved-icon">
            <v-icon size="42">
              mdi-check-bold
            </v-icon>
          </div>
          <div class="saved-title">
            {{ editMode ? 'Quiz updated' : 'Quiz saved' }}
          </div>
          <div class="saved-name">
            {{ savedSummary.title }}
          </div>
          <div class="saved-message">
            {{ savedSummary.count }} questions {{ editMode ? 'updated' : 'saved' }} successfully.
            <span v-if="savedSummary.id">
              Quiz ID: {{ savedSummary.id }}
            </span>
          </div>
        </v-card-text>

        <v-card-actions class="dialog-footer">
          <v-spacer />

          <template v-if="editMode">
            <v-btn text class="clear-btn" @click="savedDialog = false">
              Keep editing
            </v-btn>
            <v-btn class="primary-btn" @click="goToQuizzes">
              Back to Quizzes
            </v-btn>
          </template>

          <template v-else>
            <v-btn text class="clear-btn" @click="savedDialog = false">
              Keep editing
            </v-btn>
            <v-btn class="primary-btn" @click="startNewQuiz">
              Create another quiz
            </v-btn>
          </template>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar
      v-model="snack.show"
      :color="snack.color"
      :timeout="2800"
      bottom
    >
      {{ snack.text }}
    </v-snackbar>
  </div>
</template>

<script>
const emptyQuestion = () => ({
  question_text: '',
  question_image: null,
  image_preview_url: null,
  options: { A: '', B: '', C: '', D: '', E: '' },
  correct_answer: '',
  difficulty: 'medium',
  explanation: ''
})

const emptyQuiz = () => ({
  title: '',
  topic: '',
  description: '',
  grade_id: null,
  al_stream: null,
  subject_id: null,
  exam_term_id: null,
  lesson_id: null,
  government_exam_id: null,
  government_exam_subject_id: null,
  medium: 'si',
  target_questions: 10,
  shuffle_questions: true
})

export default {
  middleware: 'auth',

  data () {
    return {
      saving: false,
      uploadingImage: false,
      loadingGrades: false,
      loadingSubjects: false,
      loadingTerms: false,
      loadingLessons: false,
      loadingGovernmentExams: false,
      loadingGovernmentSubjects: false,

      // Prevents stale subject responses when stream changes quickly
      subjectRequestId: 0,

      // Edit mode
      editMode: false,
      editingQuizId: null,
      savedQuizId: null,
      loadingQuiz: false,

      savedDialog: false,
      savedSummary: { id: null, title: '', count: 0 },

      snack: { show: true, text: '', color: 'success' },

      grades: [],
      subjects: [],
      terms: [],
      lessons: [],
      governmentExams: [],
      governmentExamSubjects: [],

      streamOptions: [
        { text: 'Biological Science', value: 'bio' },
        { text: 'Physical Science / Maths', value: 'maths' },
        { text: 'Technology', value: 'technology' },
        { text: 'Arts', value: 'arts' },
        { text: 'Commerce', value: 'commerce' }
      ],

      mediums: [
        { text: 'Sinhala Medium', value: 'si' },
        { text: 'English Medium', value: 'en' },
        { text: 'Tamil Medium', value: 'ta' }
      ],

      difficultyOptions: [
        { text: 'Easy', value: 'easy' },
        { text: 'Medium', value: 'medium' },
        { text: 'Hard', value: 'hard' }
      ],

      quiz: emptyQuiz(),
      questions: [],
      current: emptyQuestion(),
      editingIndex: null
    }
  },

  computed: {
    isAlGrade () {
      const grade = this.grades.find(
        g => String(g.id) === String(this.quiz.grade_id)
      )
      if (!grade) { return false }

      const category = String(
        grade.category || grade.type || grade.level || ''
      ).toLowerCase()

      if (category.includes('al') || category.includes('advanced')) {
        return true
      }

      return /grade\s*(12|13)\b/i.test(grade.name || '')
    },

    isGovGrade () {
      const grade = this.grades.find(
        item => Number(item.id) === Number(this.quiz.grade_id)
      )

      if (!grade) { return false }

      const category = String(grade.category || '').toLowerCase()
      const slug = String(grade.slug || '').toLowerCase()

      return (
        category === 'government exam' ||
        category === 'gov' ||
        slug === 'gov' ||
        slug === 'government-exams'
      )
    },

    optionKeys () {
      return this.isAlGrade && !this.isGovGrade
        ? ['A', 'B', 'C', 'D', 'E']
        : ['A', 'B', 'C', 'D']
    },

    canSelectSubject () {
      if (!this.quiz.grade_id || this.isGovGrade) { return false }
      if (this.isAlGrade) { return !!this.quiz.al_stream }
      return true
    },

    subjectHint () {
      if (!this.quiz.grade_id) { return 'Select a grade first' }
      if (this.isGovGrade) { return '' }
      if (this.isAlGrade && !this.quiz.al_stream) {
        return 'Select a stream first'
      }
      if (this.loadingSubjects) { return 'Loading subjects...' }
      if (!this.subjects.length) {
        return 'No subjects available for this selection'
      }
      return ''
    },

    filteredSubjects () {
      if (!this.canSelectSubject) { return [] }
      return this.subjects
    },

    gradeName () {
      const grade = this.grades.find(
        item => String(item.id) === String(this.quiz.grade_id)
      )
      return grade ? grade.name : ''
    },

    selectedGovernmentExamName () {
      const exam = this.governmentExams.find(
        item => String(item.id) === String(this.quiz.government_exam_id)
      )
      return exam ? exam.name : ''
    },

    subjectName () {
      if (this.isGovGrade) {
        const subject = this.governmentExamSubjects.find(
          item =>
            String(item.id) === String(this.quiz.government_exam_subject_id)
        )
        return subject ? subject.name : ''
      }

      const subject = this.subjects.find(
        item => String(item.id) === String(this.quiz.subject_id)
      )
      return subject ? subject.name : ''
    },

    termName () {
      const term = this.terms.find(
        item => String(item.id) === String(this.quiz.exam_term_id)
      )
      return term ? term.name : ''
    },

    lessonName () {
      const lesson = this.lessons.find(
        item => String(item.id) === String(this.quiz.lesson_id)
      )

      return lesson ? lesson.title : ''
    },

    mediumName () {
      const medium = this.mediums.find(
        item => item.value === this.quiz.medium
      )
      return medium ? medium.text.replace(' Medium', '') : ''
    },

    progressPercentage () {
      const target = Number(this.quiz.target_questions)
      if (!target || target < 1) { return 0 }

      return Math.min(
        Math.round((this.questions.length / target) * 100),
        100
      )
    }
  },

  watch: {
    'quiz.grade_id' (newValue, oldValue) {
      if (String(newValue) === String(oldValue)) { return }
      if (this.loadingQuiz) { return }

      this.quiz.al_stream = null
      this.quiz.subject_id = null
      this.quiz.exam_term_id = null
      this.quiz.lesson_id = null
      this.quiz.government_exam_id = null
      this.quiz.government_exam_subject_id = null

      this.subjects = []
      this.terms = []
      this.lessons = []
      this.governmentExams = []
      this.governmentExamSubjects = []

      if (!newValue) { return }

      this.$nextTick(() => {
        if (this.isGovGrade) {
          this.loadGovernmentExams()
        } else if (!this.isAlGrade) {
          // Grade 1–11: load subjects directly.
          this.loadSubjects(newValue)
        }

        // Grade 12–13: wait until a stream is selected.
      })
    },

    'quiz.government_exam_id' (newValue, oldValue) {
      if (String(newValue) === String(oldValue)) { return }
      if (this.loadingQuiz) { return }

      this.quiz.government_exam_subject_id = null
      this.governmentExamSubjects = []

      if (newValue) {
        this.loadGovernmentExamSubjects(newValue)
      }
    },

    'quiz.al_stream' (newValue, oldValue) {
      if (newValue === oldValue) { return }
      if (this.loadingQuiz) { return }

      this.quiz.subject_id = null
      this.quiz.exam_term_id = null
      this.quiz.lesson_id = null

      this.terms = []
      this.lessons = []
      this.subjects = []

      if (
        newValue &&
        this.quiz.grade_id &&
        this.isAlGrade &&
        !this.isGovGrade
      ) {
        this.loadSubjects(this.quiz.grade_id, newValue)
      }
    },

    'quiz.subject_id' (newValue, oldValue) {
      if (String(newValue) === String(oldValue)) { return }
      if (this.loadingQuiz) { return }

      this.quiz.exam_term_id = null
      this.quiz.lesson_id = null
      this.terms = []
      this.lessons = []

      if (newValue && this.quiz.grade_id && !this.isGovGrade) {
        this.loadTerms()
      }
    },

    'quiz.exam_term_id' (newValue, oldValue) {
      if (String(newValue) === String(oldValue)) { return }
      if (this.loadingQuiz) { return }

      this.quiz.lesson_id = null
      this.lessons = []

      if (
        newValue &&
        this.quiz.grade_id &&
        this.quiz.subject_id &&
        !this.isGovGrade
      ) {
        this.loadLessons(
          this.quiz.grade_id,
          this.quiz.subject_id,
          newValue
        )
      }
    },

    // Keep the correct answer valid when switching between O/L and A/L.
    optionKeys (newKeys) {
      if (!this.current.correct_answer) { return }

      if (!newKeys.includes(this.current.correct_answer)) {
        this.current.correct_answer = ''
      }
    }
  },

  async mounted () {
    await this.loadGrades()

    const editId = this.$route.query.edit

    if (editId) {
      this.editMode = true
      this.editingQuizId = Number(editId)
      await this.loadQuiz(this.editingQuizId)
    }
  },

  beforeDestroy () {
    this.questions.forEach(q => this.revokeImage(q.question_image))
    this.revokeImage(this.current.question_image)
  },

  methods: {
    /* -------------------------------- API Helpers -------------------------------- */

    /**
     * Extract rows from any of the common API response shapes:
     * - Axios wrapper: { data: {...} }
     * - Laravel pagination: { data: { data: [...] } }
     * - Plain: { data: [...] } or [...]
     */
    extractRows (response) {
      let result = response

      // Axios response wrapper
      if (result && result.data !== undefined && !Array.isArray(result)) {
        result = result.data
      }

      // Laravel pagination: { data: { data: [...] } }
      if (result && result.data && Array.isArray(result.data.data)) {
        return result.data.data
      }

      // Laravel pagination or normal response: { data: [...] }
      if (result && Array.isArray(result.data)) {
        return result.data
      }

      // Direct array
      if (Array.isArray(result)) {
        return result
      }

      return []
    },

    async loadGrades () {
      this.loadingGrades = true
      try {
        const response = await this.$axios.$get('/admin/grades')
        this.grades = this.extractRows(response)

        if (!this.grades.length) {
          this.notify('No grades found. Please check the grade API.', 'error')
        }
      } catch (error) {
        this.handleApiError(error, 'Unable to load grades.')
      } finally {
        this.loadingGrades = false
      }
    },

    /**
     * Load subjects for a grade.
     *
     * For A/L grades (12/13), `stream` is required and passed as
     * `?al_stream=...` so the backend returns only subjects that
     * belong to that stream.
     *
     * A request-ID guard prevents stale responses from overriding
     * newer results when the user switches streams quickly.
     */
    async loadSubjects (gradeId, stream = null) {
      if (!gradeId) {
        this.subjects = []
        if (!this.loadingQuiz) { this.quiz.subject_id = null }
        return
      }

      if (this.isGovGrade) {
        this.subjects = []
        return
      }

      // A/L requires a selected stream.
      if (this.isAlGrade && !stream) {
        this.subjects = []
        return
      }

      const requestId = ++this.subjectRequestId

      try {
        this.loadingSubjects = true

        const response = await this.$axios.$get(
          `/admin/subjects/grade/${gradeId}`,
          {
            params: this.isAlGrade
              ? { al_stream: stream }
              : {}
          }
        )

        // Ignore outdated responses when the stream changes quickly.
        if (requestId !== this.subjectRequestId) {
          return
        }

        this.subjects = this.extractRows(response)

        if (!this.loadingQuiz) {
          this.quiz.subject_id = null
        }
      } catch (error) {
        if (requestId !== this.subjectRequestId) {
          return
        }

        console.error('Load subjects error:', error)
        this.subjects = []
        this.notify('Unable to load subjects.', 'error')
      } finally {
        if (requestId === this.subjectRequestId) {
          this.loadingSubjects = false
        }
      }
    },

    async loadTerms () {
      this.loadingTerms = true

      try {
        const response = await this.$axios.$get('/admin/exam-terms')
        this.terms = this.extractRows(response)
      } catch (error) {
        console.error('Failed to load terms:', error)
        this.terms = []
        this.notify('Failed to load exam terms.', 'error')
      } finally {
        this.loadingTerms = false
      }
    },

    async loadLessons (gradeId, subjectId, termId) {
      if (!gradeId || !subjectId || !termId) {
        this.lessons = []
        return
      }

      this.loadingLessons = true

      try {
        const response = await this.$axios.$get('/admin/lessons', {
          params: {
            grade_id: gradeId,
            subject_id: subjectId,
            term_id: termId,
            is_active: 1,
            per_page: 100
          }
        })

        this.lessons = this.extractRows(response)

        // Keep the selected lesson only if it belongs to this term's list.
        if (
          this.quiz.lesson_id &&
          !this.lessons.some(
            lesson => Number(lesson.id) === Number(this.quiz.lesson_id)
          )
        ) {
          this.quiz.lesson_id = null
        }
      } catch (error) {
        console.error('Failed to load lessons:', error)
        this.lessons = []
        this.notify('Failed to load lessons.', 'error')
      } finally {
        this.loadingLessons = false
      }
    },

    async loadGovernmentExams () {
      try {
        this.loadingGovernmentExams = true

        const response = await this.$axios.$get(
          '/admin/government-exams',
          {
            params: { is_active: 1, per_page: 100 }
          }
        )

        this.governmentExams = this.extractRows(response)
      } catch (error) {
        console.error('Load government exams error:', error)
        this.governmentExams = []
        this.notify('Unable to load government exams.', 'error')
      } finally {
        this.loadingGovernmentExams = false
      }
    },

    async loadGovernmentExamSubjects (examId) {
      if (!examId) {
        this.governmentExamSubjects = []
        return
      }

      try {
        this.loadingGovernmentSubjects = true

        const response = await this.$axios.$get(
          '/admin/government-exam-subjects',
          {
            params: {
              government_exam_id: examId,
              is_active: 1,
              per_page: 100
            }
          }
        )

        this.governmentExamSubjects = this.extractRows(response)
      } catch (error) {
        console.error('Load government exam subjects error:', error)
        this.governmentExamSubjects = []
        this.notify('Unable to load government exam subjects.', 'error')
      } finally {
        this.loadingGovernmentSubjects = false
      }
    },

    /**
     * Extract the term ID from a lesson object.
     * Supports several possible API shapes (foreign key, single
     * relationship, plural relationship, camelCase variant).
     */
    getLessonTermId (lesson) {
      if (!lesson) {
        return null
      }

      // Direct foreign-key fields
      if (lesson.term_id) {
        return Number(lesson.term_id)
      }

      if (lesson.exam_term_id) {
        return Number(lesson.exam_term_id)
      }

      // Single term relationship
      if (lesson.exam_term && lesson.exam_term.id) {
        return Number(lesson.exam_term.id)
      }

      // Multiple terms relationship (Laravel JSON)
      if (
        Array.isArray(lesson.exam_terms) &&
        lesson.exam_terms.length
      ) {
        return Number(lesson.exam_terms[0].id)
      }

      // Alternative camelCase relationship
      if (
        Array.isArray(lesson.examTerms) &&
        lesson.examTerms.length
      ) {
        return Number(lesson.examTerms[0].id)
      }

      return null
    },

    /**
     * Load an existing quiz for edit mode.
     */
    async loadQuiz (id) {
      this.loadingQuiz = true

      try {
        const response = await this.$axios.$get(
          `/admin/manual-quizzes/${id}`
        )

        if (!response || response.success !== true || !response.data) {
          throw new Error(
            (response && response.message) || 'Unable to load quiz.'
          )
        }

        const quizData = response.data

        this.savedQuizId = Number(id)

        const govSubject = quizData.government_exam_subject || null

        // Detect Government Exam quizzes (including legacy ones
        // with grade_id = NULL) so that grade_id is normalized to 10.
        const isGovernmentExam = Boolean(
          quizData.government_exam_subject_id || govSubject
        )

        // Detect the term from the loaded lesson (if the API provides
        // the lesson relation with its term). We use the helper so that
        // many possible shapes are supported.
        const lessonData = quizData.lesson || null

        const derivedTermId =
          quizData.exam_term_id ||
          this.getLessonTermId(lessonData) ||
          null

        // Load basic quiz details first.
        this.quiz = {
          title: quizData.title || '',
          topic: quizData.topic || '',
          description: quizData.description || '',

          grade_id: isGovernmentExam
            ? 10
            : (quizData.grade_id || null),

          subject_id: quizData.subject_id || null,
          exam_term_id: derivedTermId,
          lesson_id: quizData.lesson_id || null,

          government_exam_id: govSubject
            ? govSubject.government_exam_id
            : null,

          government_exam_subject_id:
            quizData.government_exam_subject_id ||
            (govSubject ? govSubject.id : null),

          al_stream: quizData.al_stream || null,
          medium: quizData.medium || 'si',

          target_questions: Number(
            quizData.total_questions ||
            (quizData.questions ? quizData.questions.length : 10)
          ),

          shuffle_questions: Boolean(quizData.shuffle_questions)
        }

        // Load questions.
        this.questions = (quizData.questions || []).map((question) => {
          const optionsMap = {
            A: '',
            B: '',
            C: '',
            D: '',
            E: ''
          }

          ;(question.options || []).forEach((opt) => {
            if (optionsMap[opt.option_key] !== undefined) {
              optionsMap[opt.option_key] = opt.option_text || ''
            }
          })

          return {
            temp_id: `existing-${question.id}`,
            id: question.id,

            question_text: question.question_text || '',

            // Permanent R2 object path (database column).
            question_image: question.question_image || null,

            // Temporary signed URL for Admin preview only.
            image_preview_url:
              question.admin_preview_url ||
              question.image_preview_url ||
              null,

            options: optionsMap,
            correct_answer: question.correct_answer || '',
            difficulty: question.difficulty || 'medium',
            explanation: question.explanation || ''
          }
        })

        // Load dependent dropdowns.
        if (this.isGovGrade) {
          await this.loadGovernmentExams()

          if (this.quiz.government_exam_id) {
            await this.loadGovernmentExamSubjects(
              this.quiz.government_exam_id
            )
          }
        } else if (this.quiz.grade_id) {
          // First load subjects for the saved grade and A/L stream.
          await this.loadSubjects(
            this.quiz.grade_id,
            this.isAlGrade ? this.quiz.al_stream : null
          )

          // Then load terms for the saved subject.
          if (this.quiz.subject_id) {
            await this.loadTerms()
          }

          // Ensure the saved term is available before loading lessons.
          if (this.quiz.exam_term_id) {
            const termExists = this.terms.some(
              term => Number(term.id) === Number(this.quiz.exam_term_id)
            )

            if (!termExists) {
              console.warn(
                'Saved exam term was not found in the terms API:',
                this.quiz.exam_term_id
              )
            }
          }

          // Finally load lessons for the saved grade, subject and term.
          if (
            this.quiz.grade_id &&
            this.quiz.subject_id &&
            this.quiz.exam_term_id
          ) {
            await this.loadLessons(
              this.quiz.grade_id,
              this.quiz.subject_id,
              this.quiz.exam_term_id
            )
          }
        }

        this.editingIndex = null
        this.current = emptyQuestion()
        this.resetImageInput()
      } catch (error) {
        console.error('Load quiz error:', error)
        this.handleApiError(error, 'Unable to load quiz.')
        this.$router.replace('/questions/manual-quizzes')
      } finally {
        this.loadingQuiz = false
      }
    },

    handleApiError (error, defaultMessage) {
      const response = error && error.response ? error.response : null
      const data = response && response.data ? response.data : null

      if (response && response.status === 422 && data && data.errors) {
        const messages = Object.values(data.errors).flat()
        this.notify(messages.join(' '), 'error')
        return
      }

      if (!response) {
        this.notify((error && error.message) || defaultMessage, 'error')
        return
      }

      const message = data && data.message ? data.message : defaultMessage
      this.notify(message, 'error')
    },

    /* -------------------------------- Feedback -------------------------------- */

    notify (text, color = 'success') {
      this.snack = { show: true, text, color }
    },

    showMessage (text, color = 'success') {
      this.notify(text, color)
    },

    capitalize (text) {
      return text ? text.charAt(0).toUpperCase() + text.slice(1) : ''
    },

    /* -------------------------------- Images -------------------------------- */

    openImagePicker () {
      if (this.uploadingImage) { return }

      if (this.$refs.imageInput) {
        this.$refs.imageInput.click()
      }
    },

    async onImageSelected (event) {
      const file = event.target.files && event.target.files[0]

      if (!file) { return }

      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        this.notify('Please choose a JPG, PNG or WEBP image.', 'error')
        return this.resetImageInput()
      }

      if (file.size > 5 * 1024 * 1024) {
        this.notify('Image must be 5MB or smaller.', 'error')
        return this.resetImageInput()
      }

      const formData = new FormData()
      formData.append('image', file)

      this.uploadingImage = true

      try {
        const response = await this.$axios.$post(
          '/admin/manual-quizzes/upload-image',
          formData
        )

        if (
          !response ||
          response.success !== true ||
          !response.data ||
          !response.data.question_image ||
          !response.data.admin_preview_url
        ) {
          throw new Error('Invalid image upload response.')
        }

        // Permanent R2 path
        this.current.question_image = response.data.question_image

        // Temporary signed URL for admin preview
        this.current.image_preview_url = response.data.admin_preview_url

        this.notify('Question image uploaded successfully.', 'success')
      } catch (error) {
        console.error('Question image upload error:', error)
        this.handleApiError(error, 'Unable to upload question image.')
      } finally {
        this.uploadingImage = false
        this.resetImageInput()
      }
    },

    onImageError (event) {
      console.error(
        'Question image failed to load:',
        event.target.src
      )
    },

    removeImage () {
      if (this.uploadingImage) { return }

      this.current.question_image = null
      this.current.image_preview_url = null

      this.resetImageInput()
    },

    revokeImage (url) {
      if (url && String(url).startsWith('blob:')) {
        URL.revokeObjectURL(url)
      }
    },

    sanitizeImageUrl (url) {
      if (!url) { return null }
      return String(url).startsWith('blob:') ? null : url
    },

    resetImageInput () {
      if (this.$refs.imageInput) {
        this.$refs.imageInput.value = ''
      }
    },

    /* ------------------------------ Questions ------------------------------ */

    validateQuestion () {
      const question = this.current

      if (!question.question_text || !question.question_text.trim()) {
        this.notify('Enter the question text.', 'error')
        return false
      }

      for (const key of this.optionKeys) {
        if (!question.options[key] || !question.options[key].trim()) {
          this.notify(`Enter Option ${key}.`, 'error')
          return false
        }
      }

      if (!question.correct_answer) {
        this.notify('Click a letter to mark the correct answer.', 'error')
        return false
      }

      if (!this.optionKeys.includes(question.correct_answer)) {
        this.notify('Select a valid correct answer.', 'error')
        return false
      }

      return true
    },

    saveQuestion () {
      if (this.uploadingImage) {
        this.notify('Please wait until the image upload finishes.', 'error')
        return
      }

      if (!this.validateQuestion()) { return }

      const question = this.current

      const built = {
        temp_id: this.editingIndex === null
          ? `q-${Date.now()}-${Math.random()}`
          : this.questions[this.editingIndex].temp_id,

        id: this.editingIndex === null
          ? null
          : (this.questions[this.editingIndex].id || null),

        question_text: question.question_text.trim(),

        // Permanent R2 path
        question_image: this.sanitizeImageUrl(question.question_image),

        // Temporary admin preview URL
        image_preview_url: question.image_preview_url || null,

        options: Object.fromEntries(
          this.optionKeys.map(key => [
            key,
            (question.options[key] || '').trim()
          ])
        ),

        correct_answer: question.correct_answer,
        difficulty: question.difficulty || 'medium',
        explanation: question.explanation
          ? question.explanation.trim()
          : ''
      }

      if (this.editingIndex === null) {
        this.questions.push(built)
        this.notify('Question added.')
      } else {
        const previousQuestion = this.questions[this.editingIndex]

        // Preserve previous image when editing.
        built.question_image =
          built.question_image || previousQuestion.question_image

        built.image_preview_url =
          built.image_preview_url ||
          previousQuestion.image_preview_url

        this.$set(this.questions, this.editingIndex, built)
        this.notify('Question updated.')
      }

      this.editingIndex = null
      this.current = emptyQuestion()
      this.resetImageInput()
    },

    editQuestion (index) {
      const question = this.questions[index]

      this.current = {
        question_text: question.question_text,

        question_image: question.question_image || null,

        image_preview_url:
          question.image_preview_url ||
          question.question_image ||
          null,

        options: { ...question.options },
        correct_answer: question.correct_answer,
        difficulty: question.difficulty,
        explanation: question.explanation || ''
      }

      this.editingIndex = index

      const element = this.$refs.entryCard && this.$refs.entryCard.$el

      if (element && element.scrollIntoView) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    },

    cancelEdit () {
      this.editingIndex = null
      this.current = emptyQuestion()
      this.resetImageInput()
    },

    resetCurrent () {
      if (this.editingIndex === null) {
        this.revokeImage(this.current.question_image)
      }

      this.current = emptyQuestion()

      if (this.editingIndex !== null) {
        const saved = this.questions[this.editingIndex]

        this.current.question_image = saved ? saved.question_image : null

        this.current.image_preview_url = saved
          ? (saved.image_preview_url || saved.question_image)
          : null
      }

      this.resetImageInput()
    },

    duplicateQuestion (index) {
      const question = this.questions[index]

      const copy = {
        ...question,
        id: null,
        temp_id: `q-${Date.now()}-${Math.random()}`,
        options: { ...question.options }
      }

      this.questions.splice(index + 1, 0, copy)

      if (this.editingIndex !== null && this.editingIndex > index) {
        this.editingIndex += 1
      }

      this.notify('Question duplicated.')
    },

    moveQuestion (index, direction) {
      const target = index + direction
      if (target < 0 || target >= this.questions.length) { return }

      const moved = this.questions.splice(index, 1)[0]
      this.questions.splice(target, 0, moved)

      if (this.editingIndex === index) {
        this.editingIndex = target
      } else if (this.editingIndex === target) {
        this.editingIndex = index
      }
    },

    removeQuestion (index) {
      const removed = this.questions.splice(index, 1)[0]
      this.revokeImage(removed.question_image)

      if (this.editingIndex === index) {
        this.cancelEdit()
      } else if (this.editingIndex !== null && this.editingIndex > index) {
        this.editingIndex -= 1
      }

      this.notify('Question deleted.')
    },

    /* --------------------------------- Quiz --------------------------------- */

    validateQuiz () {
      const quiz = this.quiz

      if (!quiz.title || !quiz.title.trim()) {
        return this.fail('Enter the quiz title.')
      }

      // Grade is required for both School and Government Exam quizzes.
      if (!quiz.grade_id) {
        return this.fail('Select a grade.')
      }

      // Government Exam must use Government Exams grade ID 10.
      if (this.isGovGrade && Number(quiz.grade_id) !== 10) {
        return this.fail('Invalid Government Exams grade.')
      }

      // School quizzes cannot use Government Exams grade.
      if (!this.isGovGrade && Number(quiz.grade_id) === 10) {
        return this.fail('Invalid school grade.')
      }

      if (this.isGovGrade) {
        if (!quiz.government_exam_id) {
          return this.fail('Select a Government Exam Type.')
        }

        if (!quiz.government_exam_subject_id) {
          return this.fail('Select a Government Exam Subject.')
        }
      } else {
        if (this.isAlGrade && !quiz.al_stream) {
          return this.fail('Select the A/L stream.')
        }

        if (!quiz.subject_id) {
          return this.fail('Select a subject.')
        }

        if (!quiz.exam_term_id) {
          return this.fail('Select a term.')
        }

        if (!quiz.lesson_id) {
          return this.fail('Select a lesson.')
        }
      }

      if (!quiz.medium) {
        return this.fail('Select the medium.')
      }

      if (!this.questions.length) {
        return this.fail('Add at least one question.')
      }

      if (this.editingIndex !== null) {
        return this.fail('Finish updating the question you are editing first.')
      }

      if (this.uploadingImage) {
        return this.fail('Please wait until the image upload finishes.')
      }

      if (
        this.loadingGrades ||
        this.loadingSubjects ||
        this.loadingTerms ||
        this.loadingLessons ||
        this.loadingGovernmentExams ||
        this.loadingGovernmentSubjects
      ) {
        return this.fail('Please wait until the data finishes loading.')
      }

      return true
    },

    fail (message) {
      this.notify(message, 'error')
      return false
    },

    // grade_id is always sent (10 for Government Exams, school
    // grade ID otherwise). subject_id and government_exam_subject_id remain
    // mutually exclusive based on the quiz type. lesson_id is included only
    // for school quizzes. time_limit_minutes is no longer sent (backend
    // derives it from the grade setting). exam_term_id is NOT sent because
    // the term is implied by the selected lesson on the backend.
    buildPayload () {
      return {
        title: this.quiz.title.trim(),
        topic: this.quiz.topic ? this.quiz.topic.trim() : null,
        description: this.quiz.description
          ? this.quiz.description.trim()
          : null,

        // Always send grade_id (10 for Government Exams).
        grade_id: Number(this.quiz.grade_id),

        subject_id: this.isGovGrade
          ? null
          : Number(this.quiz.subject_id),

        lesson_id: this.isGovGrade
          ? null
          : Number(this.quiz.lesson_id),

        government_exam_subject_id: this.isGovGrade
          ? Number(this.quiz.government_exam_subject_id)
          : null,

        al_stream: this.isAlGrade && !this.isGovGrade
          ? this.quiz.al_stream
          : null,

        medium: this.quiz.medium,
        shuffle_questions: Boolean(this.quiz.shuffle_questions),

        questions: this.questions.map(question => ({
          // Preserve existing question ID
          ...(question.id ? { id: question.id } : {}),

          question_text: question.question_text,

          // Save permanent R2 path only (never the temp preview URL).
          question_image: this.sanitizeImageUrl(question.question_image),

          correct_answer: question.correct_answer,
          difficulty: question.difficulty,
          explanation: question.explanation || null,

          options: Object.fromEntries(
            this.optionKeys.map(key => [
              key,
              question.options[key]
            ])
          )
        }))
      }
    },

    async saveQuiz () {
      if (this.saving || !this.validateQuiz()) { return }

      this.saving = true
      const payload = this.buildPayload()

      try {
        let response

        // Existing quiz ID
        const quizId = this.editMode
          ? this.editingQuizId
          : this.savedQuizId

        if (quizId) {
          // Update existing quiz
          response = await this.$axios.$put(
            `/admin/manual-quizzes/${quizId}`,
            payload
          )
        } else {
          // Create a new quiz only on first save
          response = await this.$axios.$post(
            '/admin/manual-quizzes',
            payload
          )
        }

        if (
          !response ||
          response.success !== true ||
          !response.data ||
          !response.data.id
        ) {
          throw new Error(
            (response && response.message) || 'Unable to save the quiz.'
          )
        }

        const savedQuiz = response.data

        // Remember the saved quiz ID
        this.savedQuizId = savedQuiz.id

        this.savedSummary = {
          id: savedQuiz.id,
          title: savedQuiz.title || payload.title,
          count: savedQuiz.total_questions || payload.questions.length
        }

        this.savedDialog = true

        this.notify(
          quizId
            ? 'Manual quiz updated successfully.'
            : 'Manual quiz saved successfully.'
        )
      } catch (error) {
        if (error.response) {
          this.handleApiError(error, 'Unable to save the quiz.')
        } else {
          this.notify(
            error.message || 'Something went wrong while saving.',
            'error'
          )
        }
      } finally {
        this.saving = false
      }
    },

    goToQuizzes () {
      this.savedDialog = false
      this.$router.push('/questions/manual-quizzes')
    },

    cancelEditMode () {
      this.$router.push('/questions/manual-quizzes')
    },

    /**
     * Start a completely new quiz after a save.
     * Exits edit mode, clears every stored ID and removes the
     * `?edit=` query parameter so the next Save uses POST.
     */
    startNewQuiz () {
      this.savedDialog = false

      // Exit edit mode completely
      this.editMode = false
      this.editingQuizId = null
      this.savedQuizId = null

      // Reset all quiz data (also clears IDs — see resetEverything)
      this.resetEverything(true)

      // Remove the ?edit= query parameter if present so a page reload
      // does not re-enter edit mode for the old quiz.
      if (this.$route.query.edit) {
        this.$router.replace({
          path: this.$route.path,
          query: {}
        })
      }
    },

    /**
     * Reset every piece of quiz state.
     * Clears quiz details, questions, dropdown data, IDs and edit flags.
     */
    resetEverything (silent = false) {
      this.questions.forEach(q => this.revokeImage(q.question_image))
      this.revokeImage(this.current.question_image)

      // Reset quiz details
      this.quiz = emptyQuiz()
      this.questions = []
      this.current = emptyQuestion()
      this.editingIndex = null

      // Reset saved / edit identifiers
      this.savedQuizId = null
      this.editingQuizId = null
      this.editMode = false

      // Reset dropdown data
      this.subjects = []
      this.terms = []
      this.lessons = []
      this.governmentExams = []
      this.governmentExamSubjects = []

      // Reset summary
      this.savedSummary = {
        id: null,
        title: '',
        count: 0
      }

      this.resetImageInput()

      if (silent !== true) {
        this.notify('Cleared. Ready for a new quiz.', 'info')
      }
    }
  }
}
</script>

<style scoped>
/* =========================================================
   PAGE
========================================================= */
.quiz-entry-page { padding-bottom: 40px; }

.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 24px;
}
.page-title { font-size: 28px; font-weight: 800; color: #f8fafc; margin: 0; }
.page-subtitle { color: #94a3b8; font-size: 14px; margin: 6px 0 0; }

.header-actions { display: flex; flex-wrap: wrap; gap: 10px; }
.header-btn { border-color: #334155 !important; color: #cbd5e1 !important; text-transform: none; }
.header-btn--accent { border-color: #22d3ee !important; color: #22d3ee !important; }

.panel-card {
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

.loading-text {
  color: #94a3b8;
  font-size: 13px;
  font-weight: 600;
}

/* =========================================================
   FIELDS
========================================================= */
.dark-field ::v-deep .v-input__slot { background: #0f172a !important; }
.dark-field ::v-deep fieldset { border-color: #334155 !important; }
.dark-field ::v-deep input,
.dark-field ::v-deep textarea,
.dark-field ::v-deep .v-select__selection { color: #f8fafc !important; }
.dark-field ::v-deep label,
.dark-field ::v-deep .v-text-field__suffix { color: #94a3b8 !important; }
.dark-field.v-input--is-focused ::v-deep fieldset { border-color: #22d3ee !important; }
.dark-switch ::v-deep label { color: #cbd5e1 !important; font-size: 14px; }

.field-label { color: #cbd5e1; font-size: 13px; font-weight: 700; margin-bottom: 8px; }
.required { color: #ef4444; }
.optional { color: #64748b; font-size: 11px; font-weight: 500; margin-left: 5px; }

/* =========================================================
   IMAGE UPLOAD
========================================================= */
.image-upload {
  min-height: 130px;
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
.image-upload:hover { border-color: #22d3ee; }
.image-upload--disabled {
  cursor: not-allowed;
  opacity: 0.85;
  pointer-events: none;
}
.upload-title { color: #e2e8f0; font-size: 14px; font-weight: 700; margin-top: 6px; }
.upload-subtitle { color: #64748b; font-size: 11px; margin-top: 3px; }

/* =========================================================
   IMAGE PREVIEW (fixed layout)
========================================================= */
.question-image-preview {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  width: auto;
  min-width: 200px;
  max-height: 280px;
  margin-top: 8px;
  padding: 8px;
  background: #111827;
  border: 1px solid #334155;
  border-radius: 10px;
  overflow: hidden;
}

.question-preview-img {
  display: block;
  max-width: 100%;
  max-height: 260px;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 6px;
}

.image-remove-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  background: rgba(15, 23, 42, 0.85) !important;
  color: #f87171 !important;
}

/* =========================================================
   OPTIONS
========================================================= */
.options-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}
.options-hint { color: #64748b; font-size: 12px; }

.option-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px 8px 8px;
  margin-bottom: 10px;
  border: 1px solid #1f2937;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.5);
  transition: border-color 0.15s ease, background 0.15s ease;
}
.option-row--correct {
  border-color: rgba(74, 222, 128, 0.5);
  background: rgba(34, 197, 94, 0.06);
}
.option-input { flex: 1; }
.option-row ::v-deep .v-input__slot { background: transparent !important; }
.option-row ::v-deep fieldset { border-color: transparent !important; }

.option-badge {
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  border-radius: 9px;
  border: 1px solid #334155;
  background: #1e293b;
  color: #22d3ee;
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.option-badge:hover { border-color: #4ade80; }
.option-badge:focus-visible { outline: 2px solid #22d3ee; outline-offset: 2px; }
.option-row--correct .option-badge {
  background: #4ade80;
  border-color: #4ade80;
  color: #052e16;
}

/* =========================================================
   DIFFICULTY (segmented)
========================================================= */
.segmented {
  display: inline-flex;
  padding: 4px;
  border: 1px solid #1f2937;
  border-radius: 10px;
  background: #0f172a;
  gap: 4px;
}
.segment {
  min-width: 92px;
  padding: 8px 16px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: #94a3b8;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.segment:hover { color: #e2e8f0; }
.segment:focus-visible { outline: 2px solid #22d3ee; outline-offset: 1px; }
.segment--easy.segment--active { background: rgba(34, 197, 94, 0.16); color: #4ade80; }
.segment--medium.segment--active { background: rgba(245, 158, 11, 0.16); color: #fbbf24; }
.segment--hard.segment--active { background: rgba(239, 68, 68, 0.16); color: #f87171; }

/* =========================================================
   ACTIONS
========================================================= */
.entry-actions { border-top: 1px solid #1f2937; padding: 16px 20px; }
.clear-btn { color: #94a3b8 !important; text-transform: none; }
.primary-btn {
  background: #22d3ee !important;
  color: #082f49 !important;
  font-weight: 700;
  text-transform: none;
  box-shadow: none !important;
}

/* =========================================================
   SIDEBAR
========================================================= */
.sidebar { position: sticky; top: 84px; }

.summary-title {
  color: #f8fafc;
  font-size: 17px;
  font-weight: 800;
  line-height: 1.35;
  word-break: break-word;
}
.summary-meta { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 18px; min-height: 22px; }
.meta-chip { font-weight: 600; }
.chip-cyan { background: rgba(34, 211, 238, 0.12) !important; color: #22d3ee !important; }
.chip-violet { background: rgba(139, 92, 246, 0.14) !important; color: #a78bfa !important; }
.chip-green { background: rgba(52, 211, 153, 0.14) !important; color: #34d399 !important; }
.chip-neutral { background: rgba(148, 163, 184, 0.14) !important; color: #cbd5e1 !important; }

.progress-row { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 8px; }
.progress-count { color: #f8fafc; font-size: 24px; font-weight: 800; }
.progress-count span { color: #64748b; font-size: 16px; font-weight: 700; }
.progress-count small { color: #64748b; font-size: 12px; font-weight: 600; margin-left: 6px; }
.progress-percent { color: #22d3ee; font-size: 13px; font-weight: 700; }
.question-progress ::v-deep .v-progress-linear__background { background-color: #1e293b !important; opacity: 1 !important; }

.entered-list {
  max-height: 380px;
  overflow-y: auto;
  border-top: 1px solid #1f2937;
}
.entered-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border-bottom: 1px solid #1f2937;
  border-left: 3px solid transparent;
}
.entered-item--editing { background: rgba(139, 92, 246, 0.08); border-left-color: #8b5cf6; }
.entered-number {
  min-width: 28px;
  height: 28px;
  border-radius: 7px;
  background: rgba(139, 92, 246, 0.14);
  color: #a78bfa;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 800;
}
.entered-content { flex: 1; min-width: 0; cursor: pointer; }
.entered-text {
  color: #e2e8f0;
  font-size: 13px;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.entered-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 5px;
  color: #94a3b8;
  font-size: 11.5px;
}
.answer-tag {
  padding: 1px 7px;
  border-radius: 5px;
  background: rgba(74, 222, 128, 0.12);
  color: #4ade80;
  font-weight: 700;
}
.difficulty-dot { width: 7px; height: 7px; border-radius: 50%; background: #64748b; margin-left: 4px; }
.dot--easy { background: #4ade80; }
.dot--medium { background: #fbbf24; }
.dot--hard { background: #f87171; }

.item-menu-btn { color: #64748b !important; }
.action-menu { background: #111827 !important; border: 1px solid #334155; }
.action-menu ::v-deep .v-list-item__title { color: #e2e8f0; font-size: 13.5px; }

.entered-empty {
  padding: 26px 20px;
  border-top: 1px solid #1f2937;
  text-align: center;
  color: #64748b;
  font-size: 13px;
}
.sidebar-actions { padding: 16px; border-top: 1px solid #1f2937; }

/* =========================================================
   DIALOG
========================================================= */
.dialog-card {
  background: #111827 !important;
  border: 1px solid #1f2937 !important;
  border-radius: 16px !important;
}
.saved-body { text-align: center; padding: 32px 28px 16px !important; }
.saved-icon {
  width: 72px;
  height: 72px;
  margin: 0 auto;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(34, 197, 94, 0.12);
  color: #4ade80;
}
.saved-title { color: #f8fafc; font-size: 20px; font-weight: 800; margin-top: 16px; }
.saved-name { color: #22d3ee; font-size: 14px; font-weight: 700; margin-top: 6px; }
.saved-message { color: #94a3b8; font-size: 13px; line-height: 1.6; margin-top: 12px; }
.dialog-footer { padding: 12px 20px 18px !important; }

/* =========================================================
   RESPONSIVE
========================================================= */
@media (max-width: 1263px) {
  .sidebar { position: static; }
}
@media (max-width: 600px) {
  .segment { min-width: 0; flex: 1; padding: 8px 10px; }
  .segmented { display: flex; }
  .question-image-preview { min-width: 0; width: 100%; }
  .question-preview-img { max-height: 220px; }
}
</style>
