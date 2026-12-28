<template>
  <div class="past-paper-quizes-page">
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <h1 class="page-title">
          Past papers
        </h1>
        <p class="page-subtitle">
          Browse the past papers you have entered by hand. Open one to read its questions, or edit it to change the details.
        </p>
      </div>

      <div class="head-actions">
        <v-btn outlined class="ghost-btn" @click="$router.push('/questions')">
          <v-icon left size="18">
            mdi-arrow-left
          </v-icon>
          Question bank
        </v-btn>

        <v-btn
          outlined
          class="create-btn"
          @click="$router.push('/past-papers/past-paper-entry')"
        >
          <v-icon left size="18">
            mdi-plus
          </v-icon>
          Add past paper
        </v-btn>

        <v-btn
          v-if="routePaperId"
          outlined
          class="ghost-btn"
          @click="viewAllPastPapers"
        >
          View All Past Papers
        </v-btn>
      </div>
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

    <!-- ============ FILTERS ============ -->
    <v-card
      v-if="!routePaperId"
      flat
      class="panel-card filter-card mb-4"
    >
      <div class="filter-row">

        <!-- Examination Category -->
        <v-select
          v-model="filters.category"
          :items="examinationCategories"
          item-text="text"
          item-value="value"
          placeholder="Any category"
          prepend-inner-icon="mdi-format-list-bulleted"
          outlined
          dense
          clearable
          hide-details
          class="dark-field filter-select"
          @change="onCategoryChange"
        />

        <!-- School Grade -->
        <v-select
          v-if="filters.category !== 'gov'"
          v-model="filters.grade_id"
          :items="filteredGrades"
          item-text="name"
          item-value="id"
          placeholder="Any grade"
          prepend-inner-icon="mdi-school-outline"
          outlined
          dense
          clearable
          hide-details
          class="dark-field filter-select"
          @change="onGradeChange"
        />

        <!-- A/L Stream -->
        <v-select
          v-if="filters.category === 'al'"
          v-model="filters.al_stream"
          :items="alStreams"
          item-text="text"
          item-value="value"
          placeholder="Any stream"
          prepend-inner-icon="mdi-source-branch"
          outlined
          dense
          clearable
          hide-details
          class="dark-field filter-select"
          @change="onAlStreamChange"
        />

        <!-- School Subject -->
        <v-select
          v-if="filters.category !== 'gov'"
          v-model="filters.subject_id"
          :items="filteredSubjects"
          item-text="name"
          item-value="id"
          placeholder="Any subject"
          prepend-inner-icon="mdi-book-open-variant"
          outlined
          dense
          clearable
          hide-details
          class="dark-field filter-select"
          @change="onFilterChange"
        />

        <!-- Government Examination -->
        <v-select
          v-if="filters.category === 'gov'"
          v-model="filters.government_exam_id"
          :items="governmentExams"
          item-text="name"
          item-value="id"
          placeholder="Any government exam"
          prepend-inner-icon="mdi-bank-outline"
          outlined
          dense
          clearable
          hide-details
          class="dark-field filter-select"
          @change="onGovernmentExamChange"
        />

        <!-- Government Exam Subject -->
        <v-select
          v-if="filters.category === 'gov'"
          v-model="filters.government_exam_subject_id"
          :items="filteredGovernmentExamSubjects"
          item-text="name"
          item-value="id"
          placeholder="Any exam subject"
          prepend-inner-icon="mdi-book-open-page-variant"
          outlined
          dense
          clearable
          hide-details
          class="dark-field filter-select"
          @change="onFilterChange"
        >
          <template #item="{ item }">
            <v-list-item-content>
              <v-list-item-title>
                {{ item.name }}
              </v-list-item-title>

              <v-list-item-subtitle
                v-if="item.exams && item.exams.length > 1"
              >
                Common subject · {{ item.exams.length }} exams
              </v-list-item-subtitle>
            </v-list-item-content>
          </template>
        </v-select>

        <!-- Year -->
        <v-select
          v-model="filters.year"
          :items="years"
          placeholder="Any year"
          prepend-inner-icon="mdi-calendar-outline"
          outlined
          dense
          clearable
          hide-details
          class="dark-field filter-select filter-select--small"
          @change="onFilterChange"
        />

        <!-- Medium -->
        <v-select
          v-model="filters.medium"
          :items="mediums"
          item-text="text"
          item-value="value"
          placeholder="Any medium"
          prepend-inner-icon="mdi-translate"
          outlined
          dense
          clearable
          hide-details
          class="dark-field filter-select filter-select--small"
          @change="onFilterChange"
        />

        <v-spacer />

        <v-btn
          v-if="hasActiveFilters"
          text
          class="clear-btn"
          @click="clearFilters"
        >
          Clear filters
        </v-btn>

        <v-tooltip top>
          <template #activator="{ on, attrs }">
            <v-btn
              icon
              class="refresh-btn"
              aria-label="Refresh list"
              :loading="loading"
              v-bind="attrs"
              v-on="on"
              @click="loadPastPapers"
            >
              <v-icon>mdi-refresh</v-icon>
            </v-btn>
          </template>
          <span>Refresh</span>
        </v-tooltip>

      </div>
    </v-card>

    <!-- ============ LOADING ============ -->
    <v-card v-if="loading" flat class="panel-card">
      <div class="state-box">
        <v-progress-circular indeterminate size="38" width="3" color="var(--ql-accent)" />
        <div class="state-title">
          Loading past papers…
        </div>
      </div>
    </v-card>

    <!-- ============ EMPTY ============ -->
    <v-card v-else-if="pastPapers.length === 0" flat class="panel-card">
      <div class="state-box">
        <v-icon size="46" color="var(--ql-faint)">
          mdi-file-document-off-outline
        </v-icon>
        <div class="state-title">
          {{ hasActiveFilters ? 'No past papers match these filters' : 'No past papers yet' }}
        </div>
        <div class="state-text">
          {{ hasActiveFilters ? 'Try removing a filter.' : 'Add your first past paper to see it here.' }}
        </div>
        <v-btn
          v-if="hasActiveFilters"
          small
          text
          class="clear-btn mt-2"
          @click="clearFilters"
        >
          Clear filters
        </v-btn>
        <v-btn v-else class="create-btn mt-4" @click="$router.push('/questions/past-paper-questions')">
          <v-icon left size="18">
            mdi-plus
          </v-icon>
          Add past paper
        </v-btn>
      </div>
    </v-card>

    <!-- ============ LIST ============ -->
    <v-card v-else flat class="panel-card list-card">
      <div class="list-head">
        <div>Year</div>
        <div>Paper</div>
        <div class="col-grade">
          {{ filters.category === 'gov'
            ? 'Examination'
            : 'Grade / Examination' }}
        </div>
        <div class="col-subject">
          Subject
        </div>
        <div class="col-medium">
          Medium
        </div>
        <div class="col-questions">
          Questions
        </div>
        <div class="col-actions">
          Actions
        </div>
      </div>

      <div
        v-for="paper in pastPapers"
        :key="paper.id"
        class="list-row"
        tabindex="0"
        role="button"
        :aria-label="`Open ${paper.title}`"
        @click="viewPaper(paper)"
        @keyup.enter="viewPaper(paper)"
      >
        <div>
          <span class="paper-year">{{ paper.year }}</span>
        </div>

        <div class="col-title">
          <div class="paper-title">
            {{ paper.title }}
          </div>

          <div class="paper-sub">
            <span v-if="paper.paper_number">Paper {{ paper.paper_number }}</span>
            <span v-if="paper.time_limit_minutes">{{ paper.time_limit_minutes }} min</span>
          </div>

          <!-- Shown only on small screens, where the columns are hidden -->
          <div class="row-meta">
            {{ gradeLabel(paper) }}
            · {{ subjectLabel(paper) }}
            · {{ getMediumName(paper.medium) }}
            · {{ paper.total_questions || 0 }} questions
          </div>
        </div>

        <div class="col-grade">

          <!-- Government Examinations -->
          <div
            v-if="isGovernmentPaper(paper)"
            class="exam-chip-group"
          >
            <span
              v-for="exam in getGovernmentExams(paper)"
              :key="exam.id"
              class="tag tag-cyan exam-chip"
            >
              {{ exam.name }}
            </span>

            <span
              v-if="!getGovernmentExams(paper).length"
              class="tag tag-neutral"
            >
              Unassigned examination
            </span>
          </div>

          <!-- School Grade -->
          <span v-else class="tag tag-cyan">
            {{ gradeLabel(paper) }}
          </span>

        </div>

        <div class="col-subject">
          <div class="subject-chip-group">

            <span class="tag tag-violet">
              {{ subjectLabel(paper) }}
            </span>

            <span
              v-if="isCommonGovernmentSubject(paper)"
              class="common-subject-label"
            >
              <v-icon size="13">
                mdi-link-variant
              </v-icon>

              Common subject
            </span>

            <div
              v-if="paper.al_streams && paper.al_streams.length"
              class="stream-chip-group"
            >
              <span
                v-for="stream in paper.al_streams"
                :key="stream"
                class="tag tag-neutral stream-chip"
              >
                {{ getAlStreamName(stream) }}
              </span>
            </div>

          </div>
        </div>

        <div class="col-medium">
          <span class="tag tag-green">{{ getMediumName(paper.medium) }}</span>
        </div>

        <div class="col-questions question-stat">
          {{ paper.total_questions || 0 }}
        </div>

        <div class="col-actions row-actions">
          <v-tooltip bottom>
            <template #activator="{ on }">
              <v-btn
                icon
                small
                class="act-view"
                aria-label="View questions"
                v-on="on"
                @click.stop="viewPaper(paper)"
              >
                <v-icon size="19">
                  mdi-eye-outline
                </v-icon>
              </v-btn>
            </template>
            View
          </v-tooltip>

          <v-tooltip bottom>
            <template #activator="{ on }">
              <v-btn
                icon
                small
                class="act-edit"
                aria-label="Edit paper"
                v-on="on"
                @click.stop="editPaper(paper)"
              >
                <v-icon size="19">
                  mdi-pencil-outline
                </v-icon>
              </v-btn>
            </template>
            Edit
          </v-tooltip>

          <v-tooltip bottom>
            <template #activator="{ on }">
              <v-btn
                icon
                small
                class="act-delete"
                aria-label="Delete paper"
                v-on="on"
                @click.stop="confirmDelete(paper)"
              >
                <v-icon size="19">
                  mdi-trash-can-outline
                </v-icon>
              </v-btn>
            </template>
            Delete
          </v-tooltip>
        </div>
      </div>
    </v-card>

    <!-- ============ PAGINATION ============ -->
    <div v-if="pagination.lastPage > 1" class="pagination-wrapper">
      <v-pagination
        v-model="pagination.currentPage"
        :length="pagination.lastPage"
        total-visible="7"
        color="var(--ql-accent)"
        dark
        @input="loadPastPapers"
      />
    </div>

    <!-- ============ VIEW DIALOG ============ -->
    <v-dialog v-model="viewDialog" max-width="1050" scrollable>
      <v-card class="dialog-card">
        <v-card-title class="dialog-header">
          <div v-if="selectedPaper" class="dialog-header-content">
            <div class="dialog-title">
              {{ selectedPaper.title }}
            </div>

            <div class="dialog-meta">
              <template v-if="isGovernmentPaper(selectedPaper)">

                <span class="tag tag-neutral">
                  Government Examination
                </span>

                <span
                  v-for="exam in getGovernmentExams(selectedPaper)"
                  :key="exam.id"
                  class="tag tag-cyan exam-chip"
                >
                  {{ exam.name }}
                </span>

                <span
                  v-if="!getGovernmentExams(selectedPaper).length"
                  class="tag tag-neutral"
                >
                  Unassigned examination
                </span>

              </template>

              <span v-else class="tag tag-cyan">
                {{ gradeLabel(selectedPaper) }}
              </span>

              <span v-if="subjectLabel(selectedPaper) !== '-'" class="tag tag-violet">
                {{ subjectLabel(selectedPaper) }}
              </span>
              <span class="tag tag-neutral">{{ selectedPaper.year }}</span>
              <span class="tag tag-green">{{ getMediumName(selectedPaper.medium) }}</span>
              <span v-if="selectedPaper.time_limit_minutes" class="tag tag-neutral">
                {{ selectedPaper.time_limit_minutes }} min
              </span>
            </div>
          </div>
          <div v-else class="dialog-title">
            Past paper
          </div>

          <v-spacer />

          <v-btn icon class="close-dialog-btn" aria-label="Close" @click="viewDialog = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-divider class="dialog-divider" />

        <v-card-text class="dialog-body">
          <!-- Loading -->
          <div v-if="loadingView" class="dialog-loading">
            <v-progress-circular indeterminate color="var(--ql-accent)" size="38" />
            <div>Loading questions…</div>
          </div>

          <!-- Questions -->
          <div
            v-else-if="selectedPaper && selectedPaper.questions && selectedPaper.questions.length"
          >
            <div
              v-for="question in selectedPaper.questions"
              :key="question.id"
              class="quiz-question"
            >
              <div class="question-header">
                <div class="question-number">
                  {{ question.question_number }}
                </div>

                <div class="question-heading">
                  Question {{ question.question_number }}
                </div>

                <v-spacer />

                <span class="diff-pill" :class="getDifficultyClass(question.difficulty)">
                  {{ question.difficulty }}
                </span>
              </div>

              <div class="question-text">
                {{ question.question_text }}
              </div>

              <!-- Question Image -->
              <div
                v-if="question.image_display_url && !question.image_load_failed"
                class="question-image"
              >
                <img
                  :src="question.image_display_url"
                  :alt="`Question ${question.question_number} image`"
                  @load="handleImageLoad(question)"
                  @error="handleImageError($event, question)"
                >
              </div>

              <!-- Image Load Error -->
              <div
                v-else-if="question.image_url || question.admin_preview_url"
                class="question-image-error"
              >
                <v-icon color="var(--ql-red)" size="22">
                  mdi-image-broken-variant
                </v-icon>
                <span>Question image could not be loaded.</span>
              </div>

              <!-- Multiple Accepted Answers -->
              <div
                v-if="getAcceptedAnswers(question).length > 1"
                class="accepted-answers-info mb-3"
              >
                <v-icon left size="18" color="var(--ql-green-text)">
                  mdi-check-all
                </v-icon>

                <span>
                  {{ getAcceptedAnswers(question).length }} accepted answers
                  — {{ getAcceptedAnswers(question).join(', ') }}
                </span>
              </div>

              <!-- Options -->
              <div class="options-grid">
                <div
                  v-for="option in question.options"
                  :key="option.id"
                  class="quiz-option"
                  :class="{
                    'correct-option': isCorrectOption(question, option.option_key),
                    'has-option-image': !!option.image_display_url
                  }"
                >
                  <!-- Option Key -->
                  <div class="option-key">
                    {{ option.option_key }}
                  </div>

                  <!-- Option Content -->
                  <div class="option-content">
                    <!-- Text Answer -->
                    <div
                      v-if="option.option_text"
                      class="option-text"
                    >
                      {{ option.option_text }}
                    </div>

                    <!-- Image Answer -->
                    <div
                      v-if="option.image_display_url && !option.image_load_failed"
                      class="option-image-wrapper"
                    >
                      <img
                        :src="option.image_display_url"
                        :alt="`Question ${question.question_number} - Option ${option.option_key}`"
                        class="option-answer-image"
                        loading="lazy"
                        @load="handleOptionImageLoad(option)"
                        @error="handleOptionImageError($event, option)"
                      >
                    </div>

                    <!-- Image Load Error -->
                    <div
                      v-else-if="option.image_display_url && option.image_load_failed"
                      class="option-image-error"
                    >
                      <v-icon
                        size="20"
                        color="var(--ql-red)"
                      >
                        mdi-image-broken-variant
                      </v-icon>

                      <span>Answer image could not be loaded.</span>
                    </div>

                    <!-- Empty Answer -->
                    <div
                      v-if="!option.option_text && !option.image_display_url"
                      class="option-empty"
                    >
                      No answer content
                    </div>
                  </div>

                  <!-- Correct Answer Indicator -->
                  <v-icon
                    v-if="isCorrectOption(question, option.option_key)"
                    size="18"
                    color="var(--ql-green-text)"
                    class="option-correct-icon"
                  >
                    mdi-check-circle
                  </v-icon>
                </div>
              </div>

              <div v-if="question.explanation" class="explanation-box">
                <div class="explanation-heading">
                  <v-icon left size="16">
                    mdi-lightbulb-outline
                  </v-icon>
                  Explanation
                </div>

                <div class="explanation-text">
                  {{ question.explanation }}
                </div>
              </div>
            </div>
          </div>

          <!-- No Questions -->
          <div v-else class="dialog-empty">
            <v-icon size="46" color="var(--ql-faint)">
              mdi-help-circle-outline
            </v-icon>
            <div>No questions found for this paper.</div>
          </div>
        </v-card-text>

        <v-card-actions class="dialog-footer">
          <div v-if="selectedPaper" class="footer-question-count">
            {{ selectedPaper.questions ? selectedPaper.questions.length : 0 }}
            questions
          </div>

          <v-spacer />

          <v-btn text class="cancel-btn" @click="viewDialog = false">
            Close
          </v-btn>

          <v-btn
            class="create-btn"
            :disabled="!selectedPaper"
            @click="editSelectedPaper"
          >
            <v-icon left size="17">
              mdi-pencil-outline
            </v-icon>
            Edit paper
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ DELETE DIALOG ============ -->
    <v-dialog v-model="deleteDialog" max-width="460" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title-sm">
          Delete this past paper?
        </v-card-title>

        <v-card-text class="delete-text">
          <strong>{{ paperToDelete ? paperToDelete.title : '' }}</strong>
          will be removed together with all its questions and answer options.
          This can’t be undone.
        </v-card-text>

        <v-card-actions class="dialog-footer">
          <v-spacer />

          <v-btn text class="cancel-btn" :disabled="deleting" @click="deleteDialog = false">
            Keep paper
          </v-btn>

          <v-btn
            class="danger-btn"
            :loading="deleting"
            :disabled="deleting"
            @click="deletePaper"
          >
            Delete paper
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
      loadingView: false,
      deleting: false,

      snackbar: false,
      snackbarMessage: '',
      snackbarColor: 'success',

      grades: [],
      subjects: [],

      governmentExams: [],
      governmentExamSubjects: [],

      listRequestId: 0,

      pastPapers: [],

      totalPapers: 0,
      totalQuestions: 0,

      examinationCategories: [
        { text: 'Primary', value: 'primary' },
        { text: 'Grade 5 Scholarship', value: 'scholarship' },
        { text: 'G.C.E. O/L', value: 'ol' },
        { text: 'G.C.E. A/L', value: 'al' },
        { text: 'Government Examinations', value: 'gov' }
      ],

      alStreams: [
        { text: 'Biological Science', value: 'bio' },
        { text: 'Physical Science', value: 'maths' },
        { text: 'Technology', value: 'technology' },
        { text: 'Arts', value: 'arts' },
        { text: 'Commerce', value: 'commerce' }
      ],

      filters: {
        category: null,
        grade_id: null,
        subject_id: null,
        government_exam_id: null,
        government_exam_subject_id: null,
        al_stream: null,
        year: null,
        medium: null
      },

      years: Array.from(
        { length: 30 },
        (_, index) => new Date().getFullYear() - index
      ),

      mediums: [
        { text: 'Sinhala', value: 'si' },
        { text: 'English', value: 'en' },
        { text: 'Tamil', value: 'ta' }
      ],

      pagination: {
        currentPage: 1,
        lastPage: 1,
        perPage: 20,
        total: 0
      },

      selectedPaper: null,
      viewDialog: false,

      deleteDialog: false,
      paperToDelete: null
    }
  },

  computed: {
    routePaperId () {
      return this.$route.query.id || null
    },

    latestYear () {
      if (!this.pastPapers.length) {
        return null
      }

      const years = this.pastPapers
        .map(paper => Number(paper.year))
        .filter(year => year)

      if (!years.length) {
        return null
      }

      return Math.max(...years)
    },

    hasActiveFilters () {
      return Object.values(this.filters).some(
        value => value !== null &&
          value !== undefined &&
          value !== ''
      )
    },

    /**
     * Filter grade list by selected category.
     */
    filteredGrades () {
      const category = this.filters.category

      if (category === 'gov') {
        return []
      }

      if (!category) {
        return this.grades
      }

      const gradeCategory = category === 'scholarship'
        ? 'primary'
        : category

      return this.grades.filter(
        grade => grade.category === gradeCategory
      )
    },

    /**
     * Filter subject list by category, grade and A/L stream.
     */
    filteredSubjects () {
      const category = this.filters.category
      const gradeId = this.filters.grade_id
      const stream = this.filters.al_stream

      if (category === 'gov') {
        return []
      }

      return this.subjects.filter((subject) => {
        const subjectCategory = subject.grade_category

        // Category filtering
        if (category && subjectCategory) {
          const allowedCategories =
            ['primary', 'scholarship'].includes(category)
              ? ['primary', 'scholarship']
              : [category]

          if (!allowedCategories.includes(subjectCategory)) {
            return false
          }
        }

        // Grade assignments
        const assignedGrades = Array.isArray(subject.grades)
          ? subject.grades
          : null

        if (gradeId && assignedGrades) {
          const hasGrade = assignedGrades.some(
            grade => Number(grade.id) === Number(gradeId)
          )

          if (!hasGrade) {
            return false
          }
        }

        // A/L common subjects
        if (category === 'al' && stream && assignedGrades) {
          const applicableGrades = assignedGrades.filter(
            grade => gradeId
              ? Number(grade.id) === Number(gradeId)
              : grade.category === 'al' ||
                this.filteredGrades.some(
                  item => Number(item.id) === Number(grade.id)
                )
          )

          const hasStream = applicableGrades.some((grade) => {
            let streams = grade.al_streams ||
              (grade.pivot && grade.pivot.al_streams) ||
              []

            if (typeof streams === 'string') {
              try {
                streams = JSON.parse(streams)
              } catch (error) {
                streams = []
              }
            }

            return Array.isArray(streams) &&
              streams.includes(stream)
          })

          if (!hasStream) {
            return false
          }
        }

        return true
      })
    },

    /**
     * Filter government exam subjects by selected exam.
     */
    filteredGovernmentExamSubjects () {
      const examId = this.filters.government_exam_id

      if (!examId) {
        return this.governmentExamSubjects
      }

      return this.governmentExamSubjects.filter((subject) => {
        const exams = Array.isArray(subject.exams)
          ? subject.exams
          : []

        return exams.some(
          exam => Number(exam.id) === Number(examId)
        )
      })
    },

    // The question and paper-per-page numbers only count the current page,
    // so they are labelled that way.
    stats () {
      return [
        { label: 'Past papers', value: this.totalPapers, icon: 'mdi-file-document-multiple-outline', cls: 'cyan' },
        { label: 'Shown on this page', value: this.pastPapers.length, icon: 'mdi-format-list-bulleted', cls: 'green' },
        { label: 'Questions on this page', value: this.totalQuestions, icon: 'mdi-help-circle-outline', cls: 'violet' },
        { label: 'Latest year on this page', value: this.latestYear || '–', icon: 'mdi-calendar-range', cls: 'amber' }
      ]
    }
  },

  watch: {
    '$route.query.id' () {
      this.pagination.currentPage = 1
      this.loadPastPapers()
    }
  },

  async mounted () {
    await Promise.all([
      this.loadGrades(),
      this.loadSubjects(),
      this.loadGovernmentExams(),
      this.loadGovernmentExamSubjects()
    ])

    await this.loadPastPapers()
  },

  methods: {
    // =====================================================
    // LOAD GRADES
    // =====================================================
    async loadGrades () {
      try {
        const response = await this.$axios.get('/public/grades')

        if (response.data.success) {
          this.grades = response.data.data || []
        }
      } catch (error) {
        console.error('Unable to load grades:', error)
      }
    },

    // =====================================================
    // LOAD SUBJECTS
    // =====================================================
    async loadSubjects () {
      try {
        const response = await this.$axios.get('/public/subjects')

        if (response.data.success) {
          this.subjects = response.data.data || []
        }
      } catch (error) {
        console.error('Unable to load subjects:', error)
      }
    },

    // =====================================================
    // NORMALIZE API LIST RESPONSE
    // =====================================================
    extractApiList (payload) {
      if (Array.isArray(payload)) {
        return payload
      }

      if (payload && Array.isArray(payload.data)) {
        return payload.data
      }

      if (
        payload &&
        payload.data &&
        Array.isArray(payload.data.data)
      ) {
        return payload.data.data
      }

      return []
    },

    // =====================================================
    // LOAD GOVERNMENT EXAMS
    // =====================================================
    async loadGovernmentExams () {
      try {
        const response = await this.$axios.get(
          '/admin/government-exams',
          {
            params: {
              all: true,
              per_page: 100
            }
          }
        )

        this.governmentExams = this.extractApiList(
          response.data
        )
      } catch (error) {
        this.governmentExams = []

        this.handleApiError(
          error,
          'Unable to load government examinations.'
        )
      }
    },

    // =====================================================
    // LOAD GOVERNMENT EXAM SUBJECTS
    // =====================================================
    async loadGovernmentExamSubjects () {
      try {
        const response = await this.$axios.get(
          '/admin/government-exam-subjects',
          {
            params: {
              all: true,
              per_page: 100
            }
          }
        )

        this.governmentExamSubjects = this.extractApiList(
          response.data
        )
      } catch (error) {
        this.governmentExamSubjects = []

        this.handleApiError(
          error,
          'Unable to load government examination subjects.'
        )
      }
    },

    // =====================================================
    // LOAD PAST PAPERS
    // =====================================================
    async loadPastPapers () {
      const requestId = ++this.listRequestId

      this.loading = true

      try {
        // =================================================
        // SINGLE PAPER MODE
        // =================================================
        if (this.routePaperId) {
          const response = await this.$axios.get(
            `/admin/past-papers/${encodeURIComponent(this.routePaperId)}`
          )

          if (requestId !== this.listRequestId) {
            return
          }

          const data = response.data

          if (!data.success || !data.data) {
            throw new Error(
              data.message || 'Unable to load past paper.'
            )
          }

          const paper = data.data

          this.pastPapers = [paper]

          this.totalPapers = 1

          this.totalQuestions = Number(
            paper.total_questions ??
            (paper.questions || []).length
          )

          this.pagination.currentPage = 1
          this.pagination.lastPage = 1
          this.pagination.total = 1

          return
        }

        // =================================================
        // BUILD FILTER PARAMETERS
        // =================================================
        const params = {
          page: this.pagination.currentPage,
          per_page: this.pagination.perPage
        }

        const filters = this.filters

        if (filters.category) {
          params.category = filters.category
        }

        // =================================================
        // GOVERNMENT EXAM FILTERS
        // =================================================
        if (filters.category === 'gov') {
          if (filters.government_exam_id) {
            params.government_exam_id =
              filters.government_exam_id
          }

          if (filters.government_exam_subject_id) {
            params.government_exam_subject_id =
              filters.government_exam_subject_id
          }
        } else {
          // ===============================================
          // SCHOOL FILTERS
          // ===============================================
          if (filters.grade_id) {
            params.grade_id = filters.grade_id
          }

          if (filters.subject_id) {
            params.subject_id = filters.subject_id
          }

          if (
            filters.category === 'al' &&
            filters.al_stream
          ) {
            params.al_stream = filters.al_stream
          }
        }

        // =================================================
        // COMMON FILTERS
        // =================================================
        if (filters.year) {
          params.year = filters.year
        }

        if (filters.medium) {
          params.medium = filters.medium
        }

        // =================================================
        // API REQUEST
        // =================================================
        const response = await this.$axios.get(
          '/admin/past-papers',
          { params }
        )

        // Ignore outdated requests
        if (requestId !== this.listRequestId) {
          return
        }

        const data = response.data

        if (!data.success) {
          throw new Error(
            data.message || 'Unable to load past papers.'
          )
        }

        const result = data.data || {}

        // =================================================
        // HANDLE PAGE AFTER DELETION
        // =================================================
        const lastPage = Number(result.last_page || 1)

        if (this.pagination.currentPage > lastPage) {
          this.pagination.currentPage = lastPage

          await this.loadPastPapers()

          return
        }

        // =================================================
        // UPDATE LIST
        // =================================================
        this.pastPapers = Array.isArray(result.data)
          ? result.data
          : []

        this.totalPapers = Number(
          result.total ?? this.pastPapers.length
        )

        this.totalQuestions = this.pastPapers.reduce(
          (total, paper) =>
            total + Number(paper.total_questions || 0),
          0
        )

        // =================================================
        // UPDATE PAGINATION
        // =================================================
        this.pagination.currentPage =
          Number(result.current_page || 1)

        this.pagination.lastPage = lastPage

        this.pagination.perPage =
          Number(result.per_page || 20)

        this.pagination.total = this.totalPapers
      } catch (error) {
        if (requestId !== this.listRequestId) {
          return
        }

        this.pastPapers = []
        this.totalPapers = 0
        this.totalQuestions = 0

        this.pagination.currentPage = 1
        this.pagination.lastPage = 1
        this.pagination.total = 0

        this.handleApiError(
          error,
          'Unable to load past papers.'
        )
      } finally {
        if (requestId === this.listRequestId) {
          this.loading = false
        }
      }
    },

    // =====================================================
    // ACCEPTED ANSWERS + CORRECTNESS
    // =====================================================
    getAcceptedAnswers (question) {
      let answers = question.accepted_answers

      // Handle JSON string responses
      if (typeof answers === 'string') {
        try {
          answers = JSON.parse(answers)
        } catch (error) {
          answers = []
        }
      }

      // Use accepted answers when available
      if (Array.isArray(answers) && answers.length > 0) {
        const validAnswers = answers
          .map(answer => String(answer).trim().toUpperCase())
          .filter(answer => ['A', 'B', 'C', 'D', 'E'].includes(answer))

        if (validAnswers.length > 0) {
          return [...new Set(validAnswers)]
        }
      }

      // Fallback for existing single-answer questions
      return question.correct_answer
        ? [String(question.correct_answer).trim().toUpperCase()]
        : []
    },

    isCorrectOption (question, optionKey) {
      return this.getAcceptedAnswers(question).includes(
        String(optionKey).trim().toUpperCase()
      )
    },

    viewAllPastPapers () {
      this.$router.push({
        path: '/past-papers/past-paper-questions'
      })
    },

    // =====================================================
    // QUESTION IMAGE URL
    // =====================================================
    getQuestionImageUrl (question) {
      if (!question) {
        return null
      }

      // Always prioritize the temporary signed URL
      return question.admin_preview_url ||
        question.image_url ||
        null
    },

    // =====================================================
    // IMAGE LOAD SUCCESS
    // =====================================================
    handleImageLoad (question) {
      this.$set(question, 'image_load_failed', false)
    },

    // =====================================================
    // IMAGE LOAD ERROR
    // =====================================================
    handleImageError (event, question) {
      console.error('Question image failed to load:', {
        questionId: question.id,
        imageUrl: question.image_display_url,
        originalUrl: question.image_url,
        previewUrl: question.admin_preview_url
      })

      this.$set(question, 'image_load_failed', true)
    },

    // =====================================================
    // OPTION IMAGE LOAD SUCCESS
    // =====================================================
    handleOptionImageLoad (option) {
      this.$set(option, 'image_load_failed', false)
    },

    // =====================================================
    // OPTION IMAGE LOAD ERROR
    // =====================================================
    handleOptionImageError (event, option) {
      console.error('Answer option image failed to load:', {
        optionId: option.id,
        optionKey: option.option_key,
        imagePath: option.image_path
      })

      this.$set(option, 'image_load_failed', true)
    },

    // =====================================================
    // CATEGORY CHANGED
    // =====================================================
    onCategoryChange () {
      this.filters.grade_id = null
      this.filters.subject_id = null
      this.filters.al_stream = null

      this.filters.government_exam_id = null
      this.filters.government_exam_subject_id = null

      return this.onFilterChange()
    },

    // =====================================================
    // GRADE CHANGED
    // =====================================================
    onGradeChange () {
      this.filters.subject_id = null

      return this.onFilterChange()
    },

    // =====================================================
    // A/L STREAM CHANGED
    // =====================================================
    onAlStreamChange () {
      this.filters.subject_id = null

      return this.onFilterChange()
    },

    // =====================================================
    // GOVERNMENT EXAM CHANGED
    // =====================================================
    onGovernmentExamChange () {
      const subjectId =
        this.filters.government_exam_subject_id

      if (subjectId) {
        const stillAvailable =
          this.filteredGovernmentExamSubjects.some(
            subject =>
              Number(subject.id) === Number(subjectId)
          )

        if (!stillAvailable) {
          this.filters.government_exam_subject_id = null
        }
      }

      return this.onFilterChange()
    },

    // =====================================================
    // FILTER CHANGED
    // =====================================================
    onFilterChange () {
      this.pagination.currentPage = 1

      return this.loadPastPapers()
    },

    // =====================================================
    // VIEW PAPER
    // =====================================================
    async viewPaper (paper) {
      this.selectedPaper = null
      this.loadingView = true
      this.viewDialog = true

      try {
        const response = await this.$axios.get(
          `/admin/past-papers/${paper.id}`
        )

        const data = response.data

        if (!data.success || !data.data) {
          throw new Error(
            data.message || 'Unable to load past paper.'
          )
        }

        const pastPaper = data.data

        // Prepare question and answer option images
        pastPaper.questions = (pastPaper.questions || []).map(question => ({
          ...question,

          // Question Image
          image_display_url:
            question.admin_preview_url ||
            question.image_url ||
            null,

          image_load_failed: false,

          // Answer Option Images
          options: (question.options || []).map(option => ({
            ...option,

            image_display_url:
              option.admin_preview_url ||
              option.image_url ||
              null,

            image_load_failed: false
          }))
        }))

        this.selectedPaper = pastPaper
      } catch (error) {
        this.viewDialog = false

        this.handleApiError(
          error,
          'Unable to load past paper.'
        )
      } finally {
        this.loadingView = false
      }
    },

    // =====================================================
    // EDIT PAPER
    // =====================================================
    editPaper (paper) {
      this.$router.push({
        path: '/past-papers/past-paper-entry',
        query: {
          edit: paper.id
        }
      })
    },

    // =====================================================
    // EDIT SELECTED PAPER
    // =====================================================
    editSelectedPaper () {
      if (!this.selectedPaper) {
        return
      }

      const id = this.selectedPaper.id

      this.viewDialog = false

      this.$router.push({
        path: '/past-papers/past-paper-entry',
        query: {
          edit: id
        }
      })
    },

    // =====================================================
    // CONFIRM DELETE
    // =====================================================
    confirmDelete (paper) {
      this.paperToDelete = paper
      this.deleteDialog = true
    },

    // =====================================================
    // DELETE PAPER
    // =====================================================
    async deletePaper () {
      if (!this.paperToDelete) {
        return
      }

      this.deleting = true

      try {
        const response = await this.$axios.delete(
          `/admin/past-papers/${this.paperToDelete.id}`
        )

        const data = response.data

        if (!data.success) {
          throw new Error(data.message || 'Unable to delete past paper.')
        }

        this.showSuccess('Past paper deleted successfully.')

        this.deleteDialog = false
        this.paperToDelete = null

        await this.loadPastPapers()
      } catch (error) {
        this.handleApiError(error, 'Unable to delete past paper.')
      } finally {
        this.deleting = false
      }
    },

    // =====================================================
    // CLEAR FILTERS
    // =====================================================
    async clearFilters () {
      this.filters = {
        category: null,
        grade_id: null,
        subject_id: null,
        government_exam_id: null,
        government_exam_subject_id: null,
        al_stream: null,
        year: null,
        medium: null
      }

      this.pagination.currentPage = 1

      await this.loadPastPapers()
    },

    // =====================================================
    // GOVERNMENT PAPER HELPERS
    // =====================================================
    isGovernmentPaper (paper) {
      if (!paper) {
        return false
      }

      return paper.is_government_exam === true ||
        paper.examination_category === 'gov' ||
        (
          paper.government_exam_subject_id !== null &&
          paper.government_exam_subject_id !== undefined
        )
    },

    getGovernmentExams (paper) {
      if (!paper || !paper.government_exam_subject) {
        return []
      }

      const exams = paper.government_exam_subject.exams

      if (!Array.isArray(exams)) {
        return []
      }

      return exams.filter(
        exam => exam && exam.id && exam.name
      )
    },

    isCommonGovernmentSubject (paper) {
      return this.isGovernmentPaper(paper) &&
        this.getGovernmentExams(paper).length > 1
    },

    // =====================================================
    // LABELS
    // =====================================================
    gradeLabel (paper) {
      if (!paper) {
        return '-'
      }

      if (this.isGovernmentPaper(paper)) {
        const exams = this.getGovernmentExams(paper)

        return exams.length
          ? exams.map(exam => exam.name).join(' · ')
          : 'Unassigned examination'
      }

      return (paper.grade && paper.grade.name) || '-'
    },

    subjectLabel (paper) {
      if (!paper) {
        return '-'
      }

      if (this.isGovernmentPaper(paper)) {
        return (
          paper.government_exam_subject &&
          paper.government_exam_subject.name
        ) || '-'
      }

      return (paper.subject && paper.subject.name) || '-'
    },

    getAlStreamName (stream) {
      const labels = {
        bio: 'Bio',
        maths: 'Maths',
        technology: 'Technology',
        arts: 'Arts',
        commerce: 'Commerce'
      }

      return labels[stream] || stream
    },

    getMediumName (medium) {
      const item = this.mediums.find(
        mediumItem => mediumItem.value === medium
      )

      return item ? item.text : medium
    },

    getDifficultyClass (difficulty) {
      switch (difficulty) {
        case 'easy':
          return 'difficulty-easy'

        case 'medium':
          return 'difficulty-medium'

        case 'hard':
          return 'difficulty-hard'

        default:
          return 'difficulty-default'
      }
    },

    // =====================================================
    // API ERROR
    // =====================================================
    handleApiError (error, fallbackMessage) {
      console.error('Past Paper API Error:', error)

      if (error.response && error.response.data) {
        const responseData = error.response.data

        if (responseData.errors) {
          const firstError = Object.values(responseData.errors)[0]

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
    // SUCCESS / ERROR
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
.page-subtitle { color: var(--ql-muted); font-size: 14px; line-height: 1.5; max-width: 620px; margin: 6px 0 0; }
.head-actions { display: flex; gap: 10px; flex-wrap: wrap; }

.create-btn {
  background: linear-gradient(90deg, var(--ql-grad-a), var(--ql-grad-b)) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  box-shadow: none !important;
}
.ghost-btn {
  color: var(--ql-text-2) !important;
  border-color: var(--ql-border-strong) !important;
  letter-spacing: 0;
  text-transform: none;
  font-weight: 600;
}
.cancel-btn { color: var(--ql-muted) !important; text-transform: none; letter-spacing: 0; }
.clear-btn { color: var(--ql-accent) !important; text-transform: none; letter-spacing: 0; font-weight: 600; }
.refresh-btn { color: var(--ql-accent) !important; }
.danger-btn { background: var(--ql-red) !important; color: #fff !important; font-weight: 700; letter-spacing: 0; text-transform: none; }
.v-btn:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }

.accepted-answers-info {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(34, 197, 94, 0.08);
  border: 1px solid rgba(34, 197, 94, 0.20);
  color: var(--ql-green-text);
  font-size: 12px;
  font-weight: 600;
}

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
.stat-icon { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 10px; }
.stat-icon .v-icon { color: inherit !important; }
.stat-icon.cyan   { background: var(--ql-accent-soft); color: var(--ql-accent); }
.stat-icon.violet { background: var(--ql-violet-soft); color: var(--ql-violet-text); }
.stat-icon.green  { background: var(--ql-green-soft); color: var(--ql-green-text); }
.stat-icon.amber  { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.stat-value { color: var(--ql-text); font-family: 'Sora', 'Poppins', sans-serif; font-size: 22px; font-weight: 700; line-height: 1.1; }
.stat-label { color: var(--ql-muted); font-size: 12.5px; margin-top: 2px; }

/* ---------- Panels ---------- */
.panel-card {
  box-shadow: var(--ql-shadow) !important;
  background: var(--ql-surface) !important;
  border: 1px solid var(--ql-border);
  border-radius: 14px;
}
.filter-card { padding: 14px 16px; }
.filter-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.filter-select { flex: 0 1 200px; min-width: 150px; }
.filter-select--small { flex-basis: 150px; min-width: 130px; }

.dark-field ::v-deep .v-input__control .v-input__slot {
  background: var(--ql-field-bg) !important;
  border-radius: 8px;
}
.dark-field ::v-deep fieldset { border-color: var(--ql-border-strong) !important; }
.dark-field ::v-deep input,
.dark-field ::v-deep .v-select__selection { color: var(--ql-text) !important; }
.dark-field ::v-deep .v-label { color: var(--ql-muted) !important; }
.dark-field.v-input--is-focused ::v-deep fieldset { border-color: var(--ql-accent) !important; }
.dark-field ::v-deep .v-icon { color: var(--ql-faint) !important; }

::v-deep .v-menu__content .v-list { background: var(--ql-surface-solid) !important; }
::v-deep .v-menu__content .v-list-item__title { color: var(--ql-text-2) !important; }
::v-deep .v-menu__content .v-list-item--active { background: var(--ql-accent-soft) !important; }
::v-deep .v-menu__content .v-list-item:hover { background: var(--ql-hover) !important; }

.state-box { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 56px 20px; }
.state-title { color: var(--ql-text-2); font-size: 16px; font-weight: 600; margin-top: 14px; }
.state-text { color: var(--ql-faint); font-size: 13.5px; margin-top: 4px; }

/* ---------- List ---------- */
.list-card { overflow: hidden; }

.list-head,
.list-row {
  display: grid;
  grid-template-columns: 76px minmax(220px, 1fr) 120px 160px 110px 90px 120px;
  align-items: center;
  column-gap: 16px;
  padding: 0 20px;
}
.list-head {
  min-height: 46px;
  background: var(--ql-subtle);
  border-bottom: 1px solid var(--ql-border);
  color: var(--ql-muted);
  font-size: 12.5px;
  font-weight: 600;
}
.list-head .col-questions,
.list-head .col-actions,
.list-row .col-questions,
.list-row .col-actions { text-align: right; }

.list-row {
  min-height: 70px;
  padding-top: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--ql-row-line);
  border-left: 3px solid transparent;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.list-row:last-child { border-bottom: none; }
.list-row:hover,
.list-row:focus-visible {
  background: var(--ql-hover);
  border-left-color: var(--ql-accent);
  outline: none;
}

.paper-year {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 54px;
  height: 30px;
  padding: 0 10px;
  border-radius: 8px;
  background: var(--ql-accent-soft);
  color: var(--ql-accent);
  font-size: 12.5px;
  font-weight: 700;
}
.col-title { min-width: 0; }
.paper-title {
  color: var(--ql-text);
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.paper-sub { display: flex; gap: 10px; color: var(--ql-faint); font-size: 12px; margin-top: 2px; }
.row-meta { display: none; color: var(--ql-muted); font-size: 12px; margin-top: 3px; overflow-wrap: anywhere; }

.tag {
  display: inline-block;
  max-width: 100%;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
}
.tag-cyan    { background: var(--ql-accent-soft); color: var(--ql-accent); }
.tag-violet  { background: var(--ql-violet-soft); color: var(--ql-violet-text); }
.tag-green   { background: var(--ql-green-soft); color: var(--ql-green-text); }
.tag-neutral { background: var(--ql-neutral-soft); color: var(--ql-text-2); }

.question-stat { color: var(--ql-accent); font-size: 14.5px; font-weight: 700; }
.row-actions { display: flex; align-items: center; justify-content: flex-end; gap: 2px; }
.act-view { color: var(--ql-accent) !important; }
.act-edit { color: var(--ql-amber-text) !important; }
.act-delete { color: var(--ql-red) !important; }
.v-btn.v-btn--icon:hover { background: var(--ql-hover); }

.pagination-wrapper { display: flex; justify-content: center; margin-top: 24px; }

/* ---------- Dialogs ---------- */
.dialog-card { background: var(--ql-surface-solid) !important; border: 1px solid var(--ql-border); border-radius: 14px; overflow: hidden; }
.dialog-header { display: flex; align-items: flex-start; padding: 20px 24px 14px !important; }
.dialog-header-content { min-width: 0; }
.dialog-title,
.dialog-title-sm { color: var(--ql-text); font-family: 'Sora', 'Poppins', sans-serif; font-weight: 700; }
.dialog-title { font-size: 19px; line-height: 1.4; }
.dialog-title-sm { padding: 20px 24px 8px !important; }
.dialog-meta { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.close-dialog-btn { color: var(--ql-muted) !important; }
.dialog-divider { border-color: var(--ql-border) !important; }
.dialog-body { max-height: 72vh; padding: 8px 24px 24px !important; }
.dialog-footer { padding: 12px 24px !important; border-top: 1px solid var(--ql-row-line); }
.footer-question-count { color: var(--ql-muted); font-size: 12.5px; font-weight: 600; }
.delete-text { color: var(--ql-text-2) !important; font-size: 14.5px; line-height: 1.6; }
.delete-text strong { color: var(--ql-text); }

.dialog-loading,
.dialog-empty {
  min-height: 260px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--ql-muted);
  font-size: 13px;
}

.quiz-question { padding: 20px 0; border-bottom: 1px solid var(--ql-border); }
.quiz-question:last-child { border-bottom: none; }
.question-header { display: flex; align-items: center; gap: 10px; }
.question-number {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: var(--ql-violet-soft);
  color: var(--ql-violet-text);
  font-size: 12px;
  font-weight: 700;
}
.question-heading { color: var(--ql-text-2); font-size: 13.5px; font-weight: 600; }
.question-text { color: var(--ql-text); font-size: 14.5px; line-height: 1.75; white-space: pre-wrap; margin-top: 12px; }

.question-image {
  max-width: 680px;
  margin-top: 14px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid var(--ql-border-strong);
  background: #fff;
  padding: 8px;
}
.question-image img { display: block; width: 100%; max-height: 400px; object-fit: contain; }
.question-image-error {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--ql-red-faint);
  color: var(--ql-red);
  font-size: 13px;
}

/* =========================================
   OPTIONS (COMPACT + IMAGE SUPPORT)
========================================= */
.options-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 10px;
  margin-top: 12px;
  align-items: start;
}

.quiz-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--ql-border);
  background: var(--ql-subtle);
  min-height: unset;
}

.correct-option {
  border-color: var(--ql-green-border);
  background: var(--ql-green-faint);
}

.option-key {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--ql-neutral-soft);
  color: var(--ql-text-2);
  font-size: 11.5px;
  font-weight: 700;
}

.correct-option .option-key {
  background: var(--ql-green);
  color: var(--ql-on-accent);
}

.option-content {
  flex: 1 1 auto;
  min-width: 0;
}

.option-text {
  color: var(--ql-text-2);
  font-size: 13px;
  line-height: 1.45;
  padding: 2px 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* Image answers */
.quiz-option.has-option-image {
  align-items: flex-start;
  padding: 8px 10px;
}

.option-image-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  box-sizing: border-box;
  padding: 8px;
  margin-top: 4px;
  background: #ffffff;
  border-radius: 6px;
  overflow: hidden;
}

.option-answer-image {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 200px;
  object-fit: contain;
  margin: 0 auto;
}

.option-correct-icon {
  flex-shrink: 0;
}

.option-image-error {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px;
  border-radius: 6px;
  font-size: 12px;
  color: var(--ql-red, #ef4444);
  background: rgba(239, 68, 68, 0.08);
}

.option-empty {
  font-size: 12px;
  font-style: italic;
  color: var(--ql-faint, #94a3b8);
}

.explanation-box {
  margin-top: 16px;
  padding: 12px 14px;
  border-left: 3px solid var(--ql-accent);
  border-radius: 0 8px 8px 0;
  background: var(--ql-accent-soft);
}
.explanation-heading { display: flex; align-items: center; color: var(--ql-accent); font-size: 12.5px; font-weight: 700; }
.explanation-heading .v-icon { color: inherit !important; }
.explanation-text { color: var(--ql-text-2); font-size: 13.5px; line-height: 1.65; margin-top: 5px; white-space: pre-wrap; }

.diff-pill { padding: 2px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600; text-transform: capitalize; }
.difficulty-easy    { background: var(--ql-green-soft); color: var(--ql-green-text); }
.difficulty-medium  { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.difficulty-hard    { background: var(--ql-red-soft); color: var(--ql-red); }
.difficulty-default { background: var(--ql-neutral-soft); color: var(--ql-text-2); }

/* =====================================================
   GOVERNMENT EXAM & COMMON SUBJECT DISPLAY
===================================================== */

.exam-chip-group,
.subject-chip-group,
.stream-chip-group {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
}

.exam-chip-group,
.subject-chip-group {
  flex-direction: column;
}

.exam-chip {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  height: auto;
  min-height: 24px;
  padding: 5px 9px;
  white-space: normal !important;
  overflow-wrap: anywhere;
  line-height: 1.45;
  font-size: 11px;
}

.common-subject-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 500;
  color: var(--ql-green-text, #34d399);
}

.common-subject-label .v-icon {
  color: inherit;
}

.stream-chip-group {
  margin-top: 3px;
}

.stream-chip {
  font-size: 10px;
  padding: 3px 7px;
}

.filter-row {
  flex-wrap: wrap;
  gap: 12px;
}

.filter-select {
  min-width: 180px;
  flex: 1 1 200px;
}

.filter-select--small {
  min-width: 130px;
  flex: 1 1 140px;
}

.col-grade,
.col-subject {
  min-width: 0;
}

.dialog-meta {
  flex-wrap: wrap;
  gap: 6px;
}

/* ---------- Responsive ---------- */
@media (max-width: 1100px) {
  .list-head,
  .list-row { grid-template-columns: 76px minmax(180px, 1fr) 120px 90px 120px; }
  .col-subject,
  .col-medium { display: none; }
  .row-meta { display: block; }
}

@media (max-width: 760px) {
  .list-head { display: none; }
  .list-row {
    grid-template-columns: 64px minmax(0, 1fr) auto;
    column-gap: 12px;
    padding-left: 14px;
    padding-right: 10px;
  }
  .col-grade,
  .col-questions { display: none; }
  .options-grid { grid-template-columns: 1fr; }
}

@media (max-width: 600px) {
  .filter-select,
  .filter-select--small {
    flex: 1 1 100%;
    min-width: 0;
    width: 100%;
  }
}
</style>
