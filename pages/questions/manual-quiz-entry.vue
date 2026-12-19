<template>
  <div class="quiz-entry-page">
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <h1 class="page-title">
          {{ editMode ? 'Edit quiz' : 'Add quiz' }}
        </h1>
        <p class="page-subtitle">
          {{
            editMode
              ? 'Update the quiz details and its questions, then save your changes.'
              : 'Create a quiz by typing in its questions. Fill in the details, add your questions one by one, then save the quiz.'
          }}
        </p>
      </div>

      <div class="head-actions">
        <v-btn outlined class="ghost-btn" @click="goToQuizzes">
          <v-icon left size="18">
            mdi-file-document-edit-outline
          </v-icon>
          Manual quizzes
        </v-btn>

        <v-btn
          outlined
          class="ghost-btn"
          @click="goToQuestionBank"
        >
          <v-icon left size="18">
            mdi-arrow-left
          </v-icon>
          Question bank
        </v-btn>
      </div>
    </div>

    <!-- ============ LOADING ============ -->
    <v-card v-if="loadingQuiz" class="panel-card" flat>
      <v-card-text class="text-center py-10">
        <v-progress-circular indeterminate color="var(--ql-accent)" size="42" />
        <div class="loading-text mt-4">
          Loading quiz…
        </div>
      </v-card-text>
    </v-card>

    <v-row v-else>
      <!-- =====================================================
           MAIN COLUMN
      ====================================================== -->
      <v-col cols="12" lg="8">
        <!-- ============ QUIZ DETAILS ============ -->
        <v-card class="panel-card mb-6" flat>
          <div class="card-head">
            <span class="card-icon cyan">
              <v-icon size="20">mdi-clipboard-text-outline</v-icon>
            </span>
            <div>
              <div class="card-title">
                Quiz details
              </div>
              <div class="card-sub">
                These apply to the whole quiz.
              </div>
            </div>
          </div>

          <v-card-text class="pt-0">
            <!-- About -->
            <h3 class="group-title">
              About the quiz
            </h3>
            <v-row dense>
              <v-col cols="12" md="7">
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

              <v-col cols="12" md="5">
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

            <!-- Where it belongs -->
            <h3 class="group-title mt-5">
              Where it belongs
            </h3>
            <p class="group-hint">
              Pick the grade first. Each choice unlocks the next one.
            </p>

            <v-row dense>
              <!-- Grade -->
              <v-col cols="12" md="4">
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
              <v-col v-if="isAlGrade && !isGovGrade" cols="12" md="4">
                <v-select
                  v-model="quiz.al_stream"
                  :items="streamOptions"
                  item-text="text"
                  item-value="value"
                  label="A/L stream"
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
              <v-col v-if="isGovGrade" cols="12" md="4">
                <v-select
                  v-model="quiz.government_exam_subject_id"
                  :items="governmentExamSubjects"
                  item-text="name"
                  item-value="id"
                  label="Exam subject"
                  :placeholder="quiz.government_exam_id ? 'Select exam subject' : 'Choose an exam first'"
                  outlined
                  dense
                  hide-details
                  class="dark-field"
                  :loading="loadingGovernmentSubjects"
                  :disabled="!quiz.government_exam_id || loadingGovernmentSubjects"
                />
              </v-col>

              <!-- Normal School Subject -->
              <v-col v-if="quiz.grade_id && !isGovGrade" cols="12" md="4">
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
              <v-col v-if="quiz.grade_id && quiz.subject_id && !isGovGrade" cols="12" md="4">
                <v-select
                  v-model="quiz.exam_term_id"
                  :items="terms"
                  item-text="name"
                  item-value="id"
                  label="Term"
                  placeholder="Choose term"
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
              <v-col v-if="quiz.exam_term_id && !isGovGrade" cols="12" md="4">
                <v-select
                  v-model="quiz.lesson_id"
                  :items="lessons"
                  item-text="title"
                  item-value="id"
                  label="Lesson"
                  placeholder="Choose lesson"
                  outlined
                  dense
                  hide-details
                  class="dark-field"
                  :loading="loadingLessons"
                  :disabled="loadingLessons || !lessons.length"
                  no-data-text="No lessons available for this term"
                />
              </v-col>
            </v-row>

            <!-- Settings -->
            <h3 class="group-title mt-5">
              Quiz settings
            </h3>
            <v-row dense align="center">
              <v-col cols="12" sm="6" md="4">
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

              <v-col cols="12" sm="6" md="4">
                <v-text-field
                  v-model.number="quiz.target_questions"
                  type="number"
                  min="1"
                  label="Planned questions"
                  outlined
                  dense
                  hide-details
                  class="dark-field"
                />
              </v-col>

              <v-col cols="12" md="4">
                <div class="switch-row">
                  <div>
                    <div class="switch-title">
                      Shuffle questions
                    </div>
                    <div class="switch-sub">
                      Random order for each student
                    </div>
                  </div>
                  <v-switch
                    v-model="quiz.shuffle_questions"
                    color="success"
                    inset
                    hide-details
                    class="mt-0 pt-0"
                    aria-label="Shuffle questions"
                  />
                </div>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>

        <!-- ============ QUESTION ENTRY ============ -->
        <v-card ref="entryCard" class="panel-card" flat>
          <div class="card-head">
            <span class="card-icon violet">
              <v-icon size="20">mdi-help-circle-outline</v-icon>
            </span>
            <div>
              <div class="card-title">
                <template v-if="editingIndex === null">
                  Question {{ questions.length + 1 }}
                </template>
                <template v-else>
                  Editing question {{ editingIndex + 1 }}
                </template>
              </div>
              <div class="card-sub">
                {{ optionKeys.length }} answer options
                <template v-if="isAlGrade && !isGovGrade">
                  (A/L quizzes use A to E)
                </template>
              </div>
            </div>
            <v-spacer />
            <v-btn
              v-if="editingIndex !== null"
              small
              text
              class="link-btn"
              @click="cancelEdit"
            >
              Cancel editing
            </v-btn>
          </div>

          <v-card-text class="pt-0">
            <div class="field-label">
              Question <span class="required">*</span>
            </div>
            <v-textarea
              v-model="current.question_text"
              outlined
              rows="3"
              auto-grow
              placeholder="Type the question here…"
              hide-details
              class="dark-field"
            />

            <!-- Image -->
            <div class="field-label mt-5">
              Question image <span class="optional">Optional</span>
            </div>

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
                aria-label="Remove image"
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
              role="button"
              tabindex="0"
              @click="!uploadingImage && openImagePicker()"
              @keyup.enter="!uploadingImage && openImagePicker()"
            >
              <v-progress-circular
                v-if="uploadingImage"
                indeterminate
                size="30"
                width="3"
                color="var(--ql-accent)"
              />
              <v-icon v-else size="30" color="var(--ql-accent)">
                mdi-image-plus-outline
              </v-icon>

              <div class="upload-title">
                {{ uploadingImage ? 'Uploading image…' : 'Add an image' }}
              </div>
              <div class="upload-subtitle">
                JPG, PNG or WEBP · up to 5 MB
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

            <!-- Options -->
            <div class="options-head mt-6">
              <div class="field-label mb-0">
                Answer options <span class="required">*</span>
              </div>
              <span class="correct-status" :class="{ 'is-set': current.correct_answer }">
                <v-icon size="15">
                  {{ current.correct_answer ? 'mdi-check-circle' : 'mdi-alert-circle-outline' }}
                </v-icon>
                {{ current.correct_answer ? `Correct answer: ${current.correct_answer}` : 'Pick the correct answer' }}
              </span>
            </div>
            <p class="group-hint">
              Click a letter to mark that option as the correct answer.
            </p>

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
                :aria-label="`Mark option ${key} as the correct answer`"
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

              <v-icon v-if="current.correct_answer === key" size="20" color="var(--ql-green-text)">
                mdi-check-circle
              </v-icon>
            </div>

            <!-- Difficulty -->
            <div class="field-label mt-6">
              Difficulty
            </div>
            <div class="segmented" role="group" aria-label="Difficulty">
              <button
                v-for="d in difficultyOptions"
                :key="d.value"
                type="button"
                class="segment"
                :class="[`segment--${d.value}`, { 'segment--active': current.difficulty === d.value }]"
                :aria-pressed="current.difficulty === d.value"
                @click="current.difficulty = d.value"
              >
                {{ d.text }}
              </button>
            </div>

            <!-- Explanation -->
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
            <v-btn text class="cancel-btn" @click="resetCurrent">
              <v-icon left size="18">
                mdi-eraser
              </v-icon>
              Clear form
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

      <!-- =====================================================
           SIDEBAR
      ====================================================== -->
      <v-col cols="12" lg="4">
        <div class="sidebar">
          <v-card class="panel-card" flat>
            <v-card-text>
              <div class="summary-title">
                {{ quiz.title || 'Untitled quiz' }}
              </div>

              <div class="summary-meta">
                <span v-if="gradeName" class="tag tag-cyan">{{ gradeName }}</span>
                <span v-if="isGovGrade && selectedGovernmentExamName" class="tag tag-cyan">
                  {{ selectedGovernmentExamName }}
                </span>
                <span v-if="subjectName" class="tag tag-violet">{{ subjectName }}</span>
                <span v-if="termName" class="tag tag-violet">{{ termName }}</span>
                <span v-if="lessonName" class="tag tag-violet">{{ lessonName }}</span>
                <span v-if="quiz.medium" class="tag tag-green">{{ mediumName }}</span>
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
                color="var(--ql-accent)"
                background-color="var(--ql-track)"
              />
            </v-card-text>

            <!-- Checklist -->
            <div class="checklist">
              <div class="checklist-title">
                Before you save
              </div>
              <div
                v-for="item in checklist"
                :key="item.label"
                class="check-item"
                :class="{ done: item.done }"
              >
                <v-icon size="16">
                  {{ item.done ? 'mdi-check-circle' : 'mdi-circle-outline' }}
                </v-icon>
                {{ item.label }}
              </div>
            </div>

            <!-- Entered questions -->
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

                <button type="button" class="entered-content" @click="editQuestion(index)">
                  <span class="entered-text">{{ q.question_text }}</span>
                  <span class="entered-meta">
                    <span class="answer-tag">Answer {{ q.correct_answer }}</span>
                    <span class="difficulty-dot" :class="`dot--${q.difficulty}`" />
                    <span>{{ capitalize(q.difficulty) }}</span>
                    <v-icon v-if="q.question_image" x-small class="ml-1">
                      mdi-image-outline
                    </v-icon>
                  </span>
                </button>

                <v-menu left offset-y>
                  <template #activator="{ on }">
                    <v-btn
                      icon
                      x-small
                      class="item-menu-btn"
                      aria-label="Question actions"
                      v-on="on"
                    >
                      <v-icon size="18">
                        mdi-dots-vertical
                      </v-icon>
                    </v-btn>
                  </template>
                  <v-list dense class="action-menu">
                    <v-list-item @click="editQuestion(index)">
                      <v-list-item-icon class="mr-3">
                        <v-icon small color="var(--ql-violet-text)">
                          mdi-pencil-outline
                        </v-icon>
                      </v-list-item-icon>
                      <v-list-item-title>Edit</v-list-item-title>
                    </v-list-item>
                    <v-list-item @click="duplicateQuestion(index)">
                      <v-list-item-icon class="mr-3">
                        <v-icon small color="var(--ql-accent)">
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
                        <v-icon small color="var(--ql-red)">
                          mdi-trash-can-outline
                        </v-icon>
                      </v-list-item-icon>
                      <v-list-item-title>Delete</v-list-item-title>
                    </v-list-item>
                  </v-list>
                </v-menu>
              </div>
            </div>

            <div v-else class="entered-empty">
              <v-icon size="28" color="var(--ql-faint)">
                mdi-playlist-plus
              </v-icon>
              <div>Questions you add will be listed here.</div>
            </div>

            <div class="sidebar-actions">
              <v-btn
                block
                class="primary-btn"
                :loading="saving"
                :disabled="saving"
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
                class="cancel-btn mt-2"
                :disabled="saving"
                @click="cancelEditMode"
              >
                Cancel edit
              </v-btn>

              <v-btn
                v-else
                block
                text
                class="cancel-btn mt-2"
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

    <!-- ============ SAVED DIALOG ============ -->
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
            <v-btn text class="cancel-btn" @click="savedDialog = false">
              Keep editing
            </v-btn>
            <v-btn class="primary-btn" @click="goToQuizzes">
              Back to quizzes
            </v-btn>
          </template>

          <template v-else>
            <v-btn text class="cancel-btn" @click="savedDialog = false">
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
      :timeout="3200"
      bottom
    >
      {{ snack.text }}
    </v-snackbar>
  </div>
</template>

<script>
import { loadGradeSubjects } from '~/utils/gradeSubjects'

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

      snack: { show: false, text: '', color: 'success' },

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
    isTeacher () {
      let user = this.$store.state.auth?.user

      if (!user) {
        try {
          user = JSON.parse(localStorage.getItem('user') || '{}')
        } catch (e) {
          user = {}
        }
      }

      return user?.user_category === 'Teacher'
    },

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
    },

    // Mirrors the rules in validateQuiz() so people can see what is left.
    checklist () {
      const q = this.quiz
      const items = [
        { label: 'Quiz title', done: Boolean(q.title && q.title.trim()) },
        { label: 'Grade', done: Boolean(q.grade_id) }
      ]

      if (this.isGovGrade) {
        items.push(
          { label: 'Government exam', done: Boolean(q.government_exam_id) },
          { label: 'Exam subject', done: Boolean(q.government_exam_subject_id) }
        )
      } else {
        if (this.isAlGrade) {
          items.push({ label: 'A/L stream', done: Boolean(q.al_stream) })
        }

        items.push(
          { label: 'Subject', done: Boolean(q.subject_id) },
          { label: 'Term', done: Boolean(q.exam_term_id) },
          { label: 'Lesson', done: Boolean(q.lesson_id) }
        )
      }

      items.push({ label: 'At least one question', done: this.questions.length > 0 })

      return items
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

    const editId = Number(this.$route.query.edit)

    if (Number.isFinite(editId) && editId > 0) {
      this.editMode = true
      this.editingQuizId = editId
      await this.loadQuiz(editId)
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
     * For grades 12 and 13, filter by the selected stream for this grade.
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

        const subjects = await loadGradeSubjects(this.$axios, gradeId, this.isAlGrade ? stream : null)

        // Ignore outdated responses when the stream changes quickly.
        if (requestId !== this.subjectRequestId) {
          return
        }

        this.subjects = subjects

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
        this.$router.replace(
          this.isTeacher
            ? '/teacher/manual-quizzes'
            : '/questions/manual-quizzes'
        )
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

      this.$router.push(
        this.isTeacher
          ? '/teacher/manual-quizzes'
          : '/questions/manual-quizzes'
      )
    },

    goToQuestionBank () {
      this.$router.push(
        this.isTeacher
          ? '/teacher/questions'
          : '/questions'
      )
    },

    cancelEditMode () {
      this.$router.push(
        this.isTeacher
          ? '/teacher/manual-quizzes'
          : '/questions/manual-quizzes'
      )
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
.loading-text { color: var(--ql-muted); font-size: 13px; font-weight: 600; }

/* ---------- Buttons ---------- */
.ghost-btn {
  color: var(--ql-text-2) !important;
  border-color: var(--ql-border-strong) !important;
  letter-spacing: 0;
  text-transform: none;
  font-weight: 600;
}
.primary-btn {
  background: linear-gradient(90deg, var(--ql-grad-a), var(--ql-grad-b)) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  box-shadow: none !important;
}
.cancel-btn { color: var(--ql-muted) !important; text-transform: none; letter-spacing: 0; }
.link-btn { color: var(--ql-accent) !important; text-transform: none; letter-spacing: 0; font-weight: 600; }
.v-btn:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }

/* ---------- Cards ---------- */
.panel-card {
  box-shadow: var(--ql-shadow) !important;
  background: var(--ql-surface) !important;
  border: 1px solid var(--ql-border);
  border-radius: 14px;
}
.card-head { display: flex; align-items: center; gap: 12px; padding: 16px 20px; }
.card-icon { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 10px; }
.card-icon .v-icon { color: inherit !important; }
.card-icon.cyan   { background: var(--ql-accent-soft); color: var(--ql-accent); }
.card-icon.violet { background: var(--ql-violet-soft); color: var(--ql-violet-text); }
.card-title { color: var(--ql-text); font-family: 'Sora', 'Poppins', sans-serif; font-weight: 600; font-size: 16px; }
.card-sub { color: var(--ql-muted); font-size: 12.5px; margin-top: 2px; }
.group-title { color: var(--ql-text-2); font-size: 13px; font-weight: 700; margin: 4px 0 10px; }
.group-hint { color: var(--ql-muted); font-size: 12.5px; margin: -4px 0 12px; }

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
.dark-field ::v-deep .v-messages { color: var(--ql-muted) !important; }

::v-deep .v-menu__content .v-list { background: var(--ql-surface-solid) !important; }
::v-deep .v-menu__content .v-list-item__title { color: var(--ql-text-2) !important; }
::v-deep .v-menu__content .v-list-item--active { background: var(--ql-accent-soft) !important; }
::v-deep .v-menu__content .v-list-item:hover { background: var(--ql-hover) !important; }

.field-label { color: var(--ql-text-2); font-size: 13px; font-weight: 700; margin-bottom: 8px; }
.required { color: var(--ql-red); }
.optional { color: var(--ql-faint); font-size: 11.5px; font-weight: 500; margin-left: 6px; }

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--ql-border-strong);
  border-radius: 8px;
  background: var(--ql-field-bg);
}
.switch-title { color: var(--ql-text-2); font-size: 13px; font-weight: 600; line-height: 1.2; }
.switch-sub { color: var(--ql-faint); font-size: 11px; }

/* ---------- Image ---------- */
.image-upload {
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
.image-upload:hover,
.image-upload:focus-visible { border-color: var(--ql-accent); background: var(--ql-hover); outline: none; }
.image-upload--disabled { cursor: not-allowed; opacity: 0.85; pointer-events: none; }
.upload-title { color: var(--ql-text-2); font-size: 14px; font-weight: 600; margin-top: 6px; }
.upload-subtitle { color: var(--ql-faint); font-size: 12px; margin-top: 2px; }

.question-image-preview {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  min-width: 200px;
  max-height: 280px;
  padding: 8px;
  background: var(--ql-field-bg);
  border: 1px solid var(--ql-border-strong);
  border-radius: 10px;
  overflow: hidden;
}
.question-preview-img { display: block; max-width: 100%; max-height: 260px; width: auto; height: auto; object-fit: contain; border-radius: 6px; }
.image-remove-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  background: rgba(15, 23, 42, 0.85) !important;
  color: #FFFFFF !important;
}

/* ---------- Options ---------- */
.options-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 6px; }
.correct-status { display: inline-flex; align-items: center; gap: 5px; color: var(--ql-amber-text); font-size: 12.5px; font-weight: 600; }
.correct-status .v-icon { color: inherit !important; }
.correct-status.is-set { color: var(--ql-green-text); }

.option-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px 8px 8px;
  margin-bottom: 10px;
  border: 1px solid var(--ql-border);
  border-radius: 12px;
  background: var(--ql-subtle);
  transition: border-color 0.15s ease, background 0.15s ease;
}
.option-row--correct { border-color: var(--ql-green-border); background: var(--ql-green-faint); }
.option-input { flex: 1; }
.option-row ::v-deep .v-input__slot { background: transparent !important; }
.option-row ::v-deep fieldset { border-color: transparent !important; }

.option-badge {
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  border-radius: 50%;
  border: 0;
  background: var(--ql-neutral-soft);
  color: var(--ql-text-2);
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease;
}
.option-badge:hover { background: var(--ql-green-soft); }
.option-badge:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }
.option-row--correct .option-badge { background: var(--ql-green); color: var(--ql-on-accent); }

/* ---------- Difficulty ---------- */
.segmented {
  display: inline-flex;
  padding: 4px;
  border: 1px solid var(--ql-border-strong);
  border-radius: 10px;
  background: var(--ql-field-bg);
  gap: 4px;
}
.segment {
  min-width: 92px;
  padding: 8px 16px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--ql-muted);
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.segment:hover { color: var(--ql-text-2); }
.segment:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 1px; }
.segment--easy.segment--active   { background: var(--ql-green-soft); color: var(--ql-green-text); }
.segment--medium.segment--active { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.segment--hard.segment--active   { background: var(--ql-red-soft); color: var(--ql-red); }

.entry-actions { border-top: 1px solid var(--ql-border); padding: 14px 20px; }

/* ---------- Sidebar ---------- */
.sidebar { position: sticky; top: 16px; }
.summary-title { color: var(--ql-text); font-family: 'Sora', 'Poppins', sans-serif; font-size: 17px; font-weight: 600; line-height: 1.35; word-break: break-word; }
.summary-meta { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 16px; min-height: 22px; }
.tag { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.tag-cyan   { background: var(--ql-accent-soft); color: var(--ql-accent); }
.tag-violet { background: var(--ql-violet-soft); color: var(--ql-violet-text); }
.tag-green  { background: var(--ql-green-soft); color: var(--ql-green-text); }

.progress-row { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 8px; }
.progress-count { color: var(--ql-text); font-family: 'Sora', 'Poppins', sans-serif; font-size: 24px; font-weight: 700; }
.progress-count span { color: var(--ql-faint); font-size: 16px; font-weight: 600; }
.progress-count small { color: var(--ql-faint); font-size: 12px; font-weight: 600; margin-left: 6px; }
.progress-percent { color: var(--ql-accent); font-size: 13px; font-weight: 700; }

.checklist { padding: 14px 20px; border-top: 1px solid var(--ql-row-line); }
.checklist-title { color: var(--ql-muted); font-size: 12px; font-weight: 700; letter-spacing: 0.3px; text-transform: uppercase; margin-bottom: 8px; }
.check-item { display: flex; align-items: center; gap: 8px; padding: 3px 0; color: var(--ql-muted); font-size: 13px; }
.check-item .v-icon { color: var(--ql-faint) !important; }
.check-item.done { color: var(--ql-text-2); }
.check-item.done .v-icon { color: var(--ql-green-text) !important; }

.entered-list { max-height: 360px; overflow-y: auto; border-top: 1px solid var(--ql-row-line); }
.entered-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px 10px 10px;
  border-bottom: 1px solid var(--ql-row-line);
  border-left: 3px solid transparent;
}
.entered-item--editing { background: var(--ql-violet-soft); border-left-color: var(--ql-violet); }
.entered-number {
  flex: 0 0 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: var(--ql-violet-soft);
  color: var(--ql-violet-text);
  font-size: 12px;
  font-weight: 700;
}
.entered-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  font-family: inherit;
  cursor: pointer;
}
.entered-content:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; border-radius: 4px; }
.entered-text {
  color: var(--ql-text-2);
  font-size: 13.5px;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.entered-meta { display: flex; align-items: center; gap: 6px; margin-top: 5px; color: var(--ql-muted); font-size: 12px; }
.answer-tag { padding: 1px 8px; border-radius: 999px; background: var(--ql-green-soft); color: var(--ql-green-text); font-weight: 600; }
.difficulty-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--ql-faint); margin-left: 4px; }
.dot--easy { background: var(--ql-green); }
.dot--medium { background: var(--ql-amber); }
.dot--hard { background: var(--ql-red); }
.item-menu-btn { color: var(--ql-faint) !important; }
.action-menu { background: var(--ql-surface-solid) !important; border: 1px solid var(--ql-border); }

.entered-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 22px 20px;
  border-top: 1px solid var(--ql-row-line);
  text-align: center;
  color: var(--ql-faint);
  font-size: 13px;
}
.sidebar-actions { padding: 16px; border-top: 1px solid var(--ql-row-line); }

/* ---------- Dialog ---------- */
.dialog-card { background: var(--ql-surface-solid) !important; border: 1px solid var(--ql-border); border-radius: 14px; }
.saved-body { text-align: center; padding: 32px 28px 16px !important; }
.saved-icon {
  width: 72px;
  height: 72px;
  margin: 0 auto;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--ql-green-soft);
  color: var(--ql-green-text);
}
.saved-icon .v-icon { color: inherit !important; }
.saved-title { color: var(--ql-text); font-family: 'Sora', 'Poppins', sans-serif; font-size: 20px; font-weight: 700; margin-top: 16px; }
.saved-name { color: var(--ql-accent); font-size: 14px; font-weight: 600; margin-top: 6px; }
.saved-message { color: var(--ql-muted); font-size: 13.5px; line-height: 1.6; margin-top: 12px; }
.dialog-footer { padding: 12px 20px 18px !important; }

/* ---------- Responsive ---------- */
@media (max-width: 1263px) { .sidebar { position: static; } }
@media (max-width: 600px) {
  .segmented { display: flex; }
  .segment { min-width: 0; flex: 1; padding: 8px 10px; }
  .question-image-preview { min-width: 0; width: 100%; }
}
</style>
