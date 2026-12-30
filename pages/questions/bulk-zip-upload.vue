<template>
  <div class="zip-page">
    <div class="page-head">
      <div>
        <h1>Bulk Question ZIP Upload</h1>
        <p>Upload, configure and review questions before saving a draft quiz.</p>
      </div>
      <div class="head-actions">
        <v-btn outlined :disabled="!!busy" to="/questions/zip-import-history">
          <v-icon left small>
            mdi-history
          </v-icon> Import history
        </v-btn>
        <v-btn v-if="batch" outlined :disabled="!!busy" @click="newImport">
          <v-icon left small>
            mdi-plus
          </v-icon> New import
        </v-btn>
      </div>
    </div>

    <v-alert v-if="errorMessage" type="error" text dismissible @input="errorMessage = ''">
      {{ errorMessage }}
    </v-alert>

    <div class="workflow">
      <div
        v-for="(step, index) in steps"
        :key="step"
        class="workflow-step"
        :class="{ current: currentStep === index, done: currentStep > index }"
      >
        <span class="step-icon"><v-icon v-if="currentStep > index" small>mdi-check</v-icon><span v-else>{{ index + 1 }}</span></span>
        <span>{{ step }}</span>
      </div>
    </div>

    <v-progress-linear v-if="busy === 'load' || loadingGrades" indeterminate color="primary" class="mb-4" />

    <v-card v-if="!batch" flat class="panel pa-5 mb-5">
      <div class="section-head">
        <v-icon color="primary">
          mdi-folder-zip-outline
        </v-icon><h2>Upload ZIP package</h2>
      </div>
      <input ref="fileInput" type="file" accept=".zip,application/zip" hidden @change="onFileChange">
      <div
        class="dropzone"
        :class="{ dragging, disabled: !!busy }"
        @dragover.prevent="dragging = !busy"
        @dragleave.prevent="dragging = false"
        @drop.prevent="onDrop"
      >
        <v-icon size="48" color="primary">
          mdi-cloud-upload-outline
        </v-icon>
        <div class="drop-title">
          {{ file ? file.name : 'Drop your ZIP file here' }}
        </div>
        <div class="muted">
          {{ file ? formatSize(file.size) : 'ZIP files up to 50 MB · Maximum 500 questions' }}
        </div>
        <v-btn class="mt-4" outlined color="primary" :disabled="!!busy" @click="chooseFile">
          {{ file ? 'Choose another file' : 'Browse files' }}
        </v-btn>
        <v-btn v-if="file" text :disabled="!!busy" @click="file = null">
          Remove
        </v-btn>
      </div>
      <v-progress-linear v-if="busy === 'upload'" :value="uploadPercent" :indeterminate="uploadPercent === 100" color="primary" class="mt-4" />
      <p v-if="busy === 'upload'" class="muted mt-2 mb-0">
        {{ uploadPercent === 100 ? 'Extracting and validating package…' : 'Uploading package… ' + uploadPercent + '%' }}
      </p>
      <div class="upload-footer">
        <div class="muted">
          Required: metadata.json, questions.json and image_manifest.json.<br>Optional images must be inside images/.
        </div>
        <v-btn color="primary" depressed :loading="busy === 'upload'" :disabled="!file || !!busy" @click="upload">
          <v-icon left small>
            mdi-file-check-outline
          </v-icon> Upload &amp; validate
        </v-btn>
      </div>
    </v-card>

    <template v-if="batch">
      <v-card flat class="panel pa-5 mb-5">
        <div class="batch-header">
          <div>
            <div class="muted">
              Batch #{{ batch.id }} · {{ formatSize(batch.file_size) }}
            </div>
            <h2 class="batch-title">
              {{ (batch.quiz_configuration || {}).title || (batch.metadata || {}).title || batch.original_filename }}
            </h2>
            <div class="muted filename">
              {{ batch.original_filename }}
            </div>
          </div>
          <div class="head-actions">
            <v-chip small :color="statusColor(batch.status)" dark>
              {{ prettyStatus(batch.status) }}
            </v-chip>
            <v-btn icon :disabled="!!busy" aria-label="Refresh batch" @click="refreshBatch">
              <v-icon>mdi-refresh</v-icon>
            </v-btn>
            <v-btn v-if="batch.can_cancel && !uncertain" text color="error" :disabled="!!busy" @click="ask('cancel')">
              Cancel batch
            </v-btn>
          </div>
        </div>
        <div class="metrics">
          <div v-for="metric in metrics" :key="metric.label" class="metric">
            <v-icon small :color="metric.color">
              {{ metric.icon }}
            </v-icon>
            <div class="metric-number">
              {{ metric.value }}
            </div>
            <div class="muted">
              {{ metric.label }}
            </div>
          </div>
        </div>
        <v-alert v-if="batch.error_message" type="error" text dense class="mt-4 mb-0">
          {{ batch.error_message }}
        </v-alert>
      </v-card>

      <v-card v-if="batch.can_edit && !uncertain" flat class="panel pa-5 mb-5">
        <div class="section-head">
          <v-icon color="primary">
            mdi-tune-variant
          </v-icon><h2>Quiz configuration</h2>
        </div>
        <v-alert dense text type="info" class="mt-3">
          Package: {{ categoryLabel }} · {{ mediumLabel }} · {{ optionKeys.length }} answer options.
          Category and medium are fixed by the ZIP metadata.
        </v-alert>
        <v-form @submit.prevent="saveConfiguration">
          <v-row dense>
            <v-col cols="12" md="8">
              <v-text-field
                v-model="quiz.title"
                outlined
                dense
                label="Quiz title"
                maxlength="255"
                :disabled="!!busy"
              />
            </v-col>
            <v-col cols="12" md="4">
              <v-text-field
                v-model="quiz.topic"
                outlined
                dense
                label="Topic (optional)"
                maxlength="255"
                :disabled="!!busy"
              />
            </v-col>
            <v-col cols="12">
              <v-textarea
                v-model="quiz.description"
                outlined
                dense
                rows="2"
                label="Description (optional)"
                maxlength="10000"
                :disabled="!!busy"
              />
            </v-col>
            <template v-if="isGovernment">
              <v-col cols="12" md="6">
                <v-autocomplete
                  v-model="quiz.government_exam_id"
                  :items="governmentExams"
                  item-text="name"
                  item-value="id"
                  outlined
                  dense
                  clearable
                  label="Government Exam"
                  :loading="scopeLoading"
                  :disabled="!!busy || scopeLoading"
                  @change="onGovernmentExamChange"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-autocomplete
                  v-model="quiz.government_exam_subject_id"
                  :items="governmentSubjects"
                  item-text="name"
                  item-value="id"
                  outlined
                  dense
                  clearable
                  label="Exam subject"
                  :loading="scopeLoading"
                  :disabled="!!busy || scopeLoading || !quiz.government_exam_id"
                />
              </v-col>
            </template>
            <template v-else>
              <v-col cols="12" md="4">
                <v-autocomplete
                  v-model="quiz.grade_id"
                  :items="schoolGrades"
                  item-text="name"
                  item-value="id"
                  outlined
                  dense
                  clearable
                  label="Grade"
                  :loading="loadingGrades"
                  :disabled="!!busy || scopeLoading"
                  @change="onGradeChange"
                />
              </v-col>
              <v-col v-if="isAl" cols="12" md="4">
                <v-select
                  v-model="quiz.al_stream"
                  :items="streams"
                  outlined
                  dense
                  clearable
                  label="A/L stream"
                  :disabled="!!busy || scopeLoading"
                  @change="onStreamChange"
                />
              </v-col>
              <v-col cols="12" md="4">
                <v-autocomplete
                  v-model="quiz.subject_id"
                  :items="subjects"
                  item-text="name"
                  item-value="id"
                  outlined
                  dense
                  clearable
                  label="Subject"
                  :loading="scopeLoading"
                  :disabled="!!busy || scopeLoading || !quiz.grade_id || (isAl && !quiz.al_stream)"
                  @change="onSubjectChange"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-autocomplete
                  v-model="quiz.exam_term_id"
                  :items="terms"
                  item-text="name"
                  item-value="id"
                  outlined
                  dense
                  clearable
                  label="Exam term (optional)"
                  :loading="scopeLoading"
                  :disabled="!!busy || scopeLoading || !quiz.subject_id"
                  @change="onTermChange"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-autocomplete
                  v-model="quiz.lesson_id"
                  :items="lessons"
                  item-text="title"
                  item-value="id"
                  outlined
                  dense
                  clearable
                  label="Lesson"
                  :loading="scopeLoading"
                  :disabled="!!busy || scopeLoading || !quiz.subject_id"
                />
              </v-col>
            </template>
            <v-col cols="12">
              <v-switch
                v-model="quiz.shuffle_questions"
                inset
                dense
                class="mt-0"
                label="Shuffle questions"
                :disabled="!!busy"
              />
            </v-col>
          </v-row>
          <v-alert v-if="batch.quiz_configuration && batch.quiz_configuration.is_common_subject" type="info" dense text class="mb-3">
            Common A/L subject: {{ (batch.quiz_configuration.al_streams || []).join(', ') }}. Questions are stored once for the eligible streams.
          </v-alert>
          <div class="action-row">
            <span v-if="configurationReady" class="saved-label"><v-icon small color="success">mdi-check-circle</v-icon> Configuration saved</span>
            <span v-else class="muted">Save the configuration before running readiness checks.</span>
            <v-btn type="submit" depressed color="primary" :loading="busy === 'configure'" :disabled="!!busy || scopeLoading || rowsDirty || !configurationValid">
              Save configuration
            </v-btn>
          </div>
        </v-form>
      </v-card>

      <v-card v-if="rows.length || batch.can_edit" flat class="panel pa-5 mb-5">
        <div class="section-head wrap">
          <v-icon color="primary">
            mdi-clipboard-check-outline
          </v-icon><h2>Review questions</h2>
          <v-spacer />
          <v-btn
            v-if="batch.can_edit && !uncertain"
            small
            outlined
            color="primary"
            :disabled="!canReview || !unreviewedNumbers.length"
            :loading="busy === 'review'"
            @click="review(unreviewedNumbers, true)"
          >
            Review all valid
          </v-btn>
        </div>
        <v-alert v-if="rowsDirty" type="warning" text dense class="mt-3">
          Unsaved question changes. Save the complete revised list to revalidate it. All previous review approvals will be reset.
        </v-alert>
        <v-alert v-if="packageErrors.length" type="error" text dense class="mt-3">
          <div v-for="(message, index) in packageErrors" :key="index">
            {{ message }}
          </div>
        </v-alert>
        <div class="review-filters">
          <v-text-field
            v-model="search"
            dense
            outlined
            hide-details
            clearable
            prepend-inner-icon="mdi-magnify"
            label="Search questions"
          />
          <v-select
            v-model="rowFilter"
            :items="rowFilters"
            dense
            outlined
            hide-details
            label="Filter"
          />
        </div>
        <div v-if="!pagedRows.length" class="empty-state">
          No questions match this filter.
        </div>
        <div v-for="row in pagedRows" :key="row.row_number" class="question-card">
          <div class="question-head">
            <div class="number-pill">
              #{{ row.question_number || row.row_number }}
            </div>
            <v-chip small label :color="row.status === 'valid' ? 'success' : 'error'" dark>
              {{ prettyStatus(row.status) }}
            </v-chip>
            <v-chip v-if="row.reviewed" small outlined color="success">
              Reviewed
            </v-chip>
            <v-chip
              v-if="rowAcceptedAnswers(row).length > 1 && rowAcceptedAnswers(row).length === optionKeys.length"
              small
              outlined
              color="success"
            >
              <v-icon left x-small>
                mdi-check-all
              </v-icon>
              All answers accepted
            </v-chip>
            <v-chip
              v-else-if="rowAcceptedAnswers(row).length > 1"
              small
              outlined
              color="primary"
            >
              <v-icon left x-small>
                mdi-checkbox-multiple-marked-outline
              </v-icon>
              Multiple answers
            </v-chip>
            <v-chip v-if="row.localEdited" small outlined color="warning">
              Unsaved
            </v-chip>
            <v-spacer />
            <template v-if="batch.can_edit && !uncertain">
              <v-btn icon small :disabled="!!busy" aria-label="Edit question" @click="editRow(row)">
                <v-icon small>
                  mdi-pencil-outline
                </v-icon>
              </v-btn>
              <v-btn
                icon
                small
                color="error"
                :disabled="!!busy || rows.length <= 1"
                aria-label="Remove question"
                @click="removeRow(row)"
              >
                <v-icon small>
                  mdi-delete-outline
                </v-icon>
              </v-btn>
            </template>
          </div>
          <div class="question-text">
            {{ rowData(row).question_text || (rowData(row).question_image ? 'Image-only question' : 'No question text') }}
          </div>

          <!-- ============ ACTUAL QUESTION IMAGE ============ -->
          <div
            v-if="rowData(row).question_image"
            class="question-image-section"
          >
            <zip-inline-image
              :batch-id="batch.id"
              :question-number="storedQuestionNumber(row)"
              :path="rowData(row).question_image"
              :completed="batch.status === 'completed'"
              :alt="'Question ' + row.question_number + ' image'"
            />

            <v-btn
              x-small
              text
              color="primary"
              @click="openImage(row, null)"
            >
              <v-icon left small>
                mdi-magnify-plus-outline
              </v-icon>

              Enlarge image
            </v-btn>
          </div>

          <!-- ============ OPTION GRID ============ -->
          <div class="option-grid">
            <div
              v-for="key in optionKeys"
              :key="key"
              class="option"
              :class="{
                correct: rowAcceptedAnswers(row).includes(key)
              }"
            >
              <span class="option-key">
                {{ key }}
              </span>

              <div class="option-content">
                <!-- Option text -->
                <span v-if="optionText(row, key)">
                  {{ optionText(row, key) }}
                </span>

                <!-- Actual option image -->
                <zip-inline-image
                  v-if="optionPath(row, key)"
                  :batch-id="batch.id"
                  :question-number="storedQuestionNumber(row)"
                  :option-key="key"
                  :path="optionPath(row, key)"
                  :completed="batch.status === 'completed'"
                  :alt="'Question ' + row.question_number + ' option ' + key"
                />

                <!-- Empty option fallback -->
                <span
                  v-if="
                    !optionText(row, key) &&
                      !optionPath(row, key)
                  "
                >
                  —
                </span>

                <!-- Enlarge option image -->
                <v-btn
                  v-if="optionPath(row, key)"
                  x-small
                  text
                  color="primary"
                  @click="openImage(row, key)"
                >
                  <v-icon left x-small>
                    mdi-magnify-plus-outline
                  </v-icon>

                  Enlarge
                </v-btn>
              </div>

              <!-- Accepted answer indicator -->
              <v-icon
                v-if="rowAcceptedAnswers(row).includes(key)"
                small
                color="success"
              >
                mdi-check-circle
              </v-icon>
            </div>
          </div>

          <div class="question-meta">
            <span>
              Primary answer:
              <strong>
                {{ rowData(row).correct_answer || '—' }}
              </strong>
            </span>
            <span>
              Accepted answers:
              <strong class="accepted-answer-text">
                {{
                  rowAcceptedAnswers(row).length
                    ? rowAcceptedAnswers(row).join(', ')
                    : '—'
                }}
              </strong>
            </span>
            <span>Difficulty: {{ rowData(row).difficulty || '—' }}</span>
          </div>
          <div v-if="rowData(row).explanation" class="explanation">
            {{ rowData(row).explanation }}
          </div>
          <v-alert v-if="row.errors && row.errors.length" type="error" dense text class="mt-3 mb-0">
            <div v-for="(message, index) in row.errors" :key="index">
              {{ message }}
            </div>
          </v-alert>
          <div v-if="batch.can_edit && !uncertain && row.status === 'valid'" class="review-action">
            <v-btn small text :color="row.reviewed ? 'warning' : 'success'" :disabled="!canReview" @click="review([Number(row.question_number)], !row.reviewed)">
              {{ row.reviewed ? 'Undo review' : 'Mark reviewed' }}
            </v-btn>
          </div>
        </div>
        <v-pagination v-if="pageCount > 1" v-model="rowPage" :length="pageCount" :total-visible="7" class="mt-4" />
        <div v-if="batch.can_edit && !uncertain && (rowsDirty || packageErrors.length)" class="action-row mt-4">
          <v-btn text :disabled="!!busy || !rowsDirty" @click="discardRows">
            Discard local changes
          </v-btn>
          <v-btn depressed color="primary" :loading="busy === 'questions'" :disabled="!!busy || !rows.length" @click="ask('saveRows')">
            Save &amp; revalidate questions
          </v-btn>
        </div>
      </v-card>

      <v-card v-if="batch.can_edit && !uncertain" flat class="panel pa-5 mb-5">
        <div class="section-head">
          <v-icon color="primary">
            mdi-shield-check-outline
          </v-icon><h2>Import readiness</h2>
        </div>
        <div class="readiness-grid">
          <div v-for="item in readinessItems" :key="item.label">
            <v-icon small :color="item.done ? 'success' : 'grey'">
              {{ item.done ? 'mdi-check-circle' : 'mdi-circle-outline' }}
            </v-icon> {{ item.label }}
          </div>
        </div>
        <v-alert v-if="readiness.passed" type="success" text dense>
          All readiness checks passed. The imported quiz will be saved as an inactive draft.
        </v-alert>
        <v-alert v-if="readiness.errors && readiness.errors.length" type="error" text dense>
          <div v-for="(message, index) in readiness.errors" :key="index">
            {{ message }}
          </div>
        </v-alert>
        <div v-if="duplicateReport" class="scan-result">
          <strong>Database duplicate scan</strong>
          <div>{{ duplicateReport.scanned_questions || 0 }} existing questions scanned · {{ duplicateReport.blocking_duplicate_questions || 0 }} blocking duplicates · {{ duplicateReport.review_required_questions || 0 }} review warnings</div>
          <div v-for="(match, index) in duplicateMatches" :key="index" class="match" :class="{ blocking: match.blocking }">
            <strong>Question {{ match.question_number }} — {{ prettyStatus(match.match_type) }}</strong>
            <div>{{ match.message }} <span v-if="match.existing_question_id">(Existing question #{{ match.existing_question_id }})</span></div>
          </div>
        </div>
        <v-alert v-if="warningMessages.length" type="warning" dense text class="mt-3">
          <div v-for="(message, index) in warningMessages" :key="index">
            {{ message }}
          </div>
        </v-alert>
        <v-checkbox v-if="readiness.requires_warning_acknowledgement" v-model="acknowledge" dense label="I reviewed the displayed warnings and matching questions." :disabled="!!busy" />
        <div class="action-row">
          <v-btn outlined :loading="busy === 'readiness'" :disabled="!canCheck" @click="checkReadiness(false)">
            Check readiness
          </v-btn>
          <v-btn v-if="readiness.requires_warning_acknowledgement" outlined color="warning" :disabled="!canCheck || !acknowledge || !readiness.signature" @click="checkReadiness(true)">
            Acknowledge &amp; recheck
          </v-btn>
          <v-btn color="primary" depressed :disabled="!canImport" @click="ask('import')">
            <v-icon left small>
              mdi-database-import-outline
            </v-icon> Start import
          </v-btn>
        </div>
      </v-card>

      <v-card v-if="processing || ['completed', 'failed', 'cancelled'].includes(batch.status) || uncertain" flat class="panel pa-5 mb-5">
        <div class="section-head wrap">
          <v-icon :color="statusColor(batch.status)">
            mdi-tray-arrow-down
          </v-icon><h2>Import progress</h2><v-spacer /><strong>{{ progress.percentage || 0 }}%</strong>
        </div>
        <v-progress-linear class="mt-4 mb-3" rounded height="10" :value="progress.percentage || 0" :color="batch.status === 'failed' ? 'error' : 'primary'" />
        <div class="muted">
          {{ progress.message || batch.import_message }}
        </div>
        <div class="metrics mt-4">
          <div v-for="item in progressMetrics" :key="item.label" class="metric">
            <div class="metric-number">
              {{ item.value }}
            </div><div class="muted">
              {{ item.label }}
            </div>
          </div>
        </div>
        <v-alert v-if="batch.status === 'completed'" type="success" text dense class="mt-4 mb-0">
          Quiz #{{ batch.manual_quiz_id }} created as an inactive draft. Do not publish until student compatibility checks are complete.
        </v-alert>
        <v-alert v-if="uncertain" type="warning" text dense class="mt-4 mb-0">
          The last import request could not be verified. Refresh this same batch before submitting again.
        </v-alert>
        <div class="action-row mt-4">
          <v-btn outlined :disabled="!!busy" @click="refreshBatch">
            Refresh status
          </v-btn>
          <v-btn text to="/questions/zip-import-history">
            Import history
          </v-btn>
          <v-btn v-if="batch.status === 'completed'" depressed color="primary" to="/questions/manual-quizzes">
            Manual quizzes
          </v-btn>
        </div>
      </v-card>
    </template>

    <v-dialog v-model="editDialog" max-width="850" scrollable>
      <v-card v-if="editForm">
        <v-card-title>Edit question</v-card-title>
        <v-card-text>
          <v-text-field
            v-model="editForm.question_number"
            type="number"
            outlined
            dense
            label="Question number"
            min="1"
            max="500"
          />
          <v-textarea v-model="editForm.question_text" outlined dense label="Question text" rows="3" />
          <v-autocomplete
            v-model="editForm.question_image"
            :items="imageChoices"
            clearable
            outlined
            dense
            label="Question image from ZIP"
          />
          <div v-for="key in optionKeys" :key="key" class="edit-option">
            <v-textarea v-model="editForm.options[key]" outlined dense rows="2" :label="'Option ' + key + ' text'" />
            <v-autocomplete
              v-model="editForm.option_images[key]"
              :items="imageChoices"
              clearable
              outlined
              dense
              :label="'Option ' + key + ' image from ZIP'"
            />
          </div>

          <v-row dense>
            <v-col cols="12" sm="6">
              <v-select
                :value="editForm.correct_answer"
                :items="optionKeys"
                outlined
                dense
                label="Primary correct answer"
                @change="onPrimaryAnswerChange"
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-select
                v-model="editForm.difficulty"
                :items="['easy', 'medium', 'hard']"
                outlined
                dense
                label="Difficulty"
              />
            </v-col>
          </v-row>

          <!-- ============ ACCEPTED ANSWERS ============ -->
          <div class="accepted-answer-panel mb-4">
            <div class="accepted-answer-head">
              <div>
                <div class="accepted-answer-title">
                  Accepted answers
                </div>
                <div class="muted">
                  Select all options that should receive marks.
                </div>
              </div>
              <div class="accepted-answer-actions">
                <v-btn
                  small
                  text
                  color="primary"
                  @click="selectAllAcceptedAnswers"
                >
                  <v-icon left small>
                    mdi-check-all
                  </v-icon>
                  Select all
                </v-btn>
                <v-btn
                  small
                  text
                  @click="resetAcceptedAnswers"
                >
                  <v-icon left small>
                    mdi-refresh
                  </v-icon>
                  Reset
                </v-btn>
              </div>
            </div>

            <div class="accepted-answer-grid">
              <div
                v-for="key in optionKeys"
                :key="'accepted-' + key"
                class="accepted-answer-item"
                :class="{
                  selected: editForm.accepted_answers.includes(key)
                }"
              >
                <v-checkbox
                  :input-value="editForm.accepted_answers.includes(key)"
                  :disabled="editForm.correct_answer === key"
                  color="success"
                  dense
                  hide-details
                  class="mt-0 pt-0"
                  @change="toggleAcceptedAnswer(key, $event)"
                >
                  <template #label>
                    <span class="accepted-answer-option">
                      {{ key }}
                    </span>
                  </template>
                </v-checkbox>
                <v-chip
                  v-if="editForm.correct_answer === key"
                  x-small
                  outlined
                  color="primary"
                >
                  Primary
                </v-chip>
              </div>
            </div>

            <v-alert
              v-if="editForm.accepted_answers.length === optionKeys.length"
              type="success"
              text
              dense
              class="mt-3 mb-0"
            >
              All options are accepted as correct answers.
            </v-alert>
            <v-alert
              v-else-if="editForm.accepted_answers.length > 1"
              type="info"
              text
              dense
              class="mt-3 mb-0"
            >
              {{ editForm.accepted_answers.length }} accepted answers:
              {{ editForm.accepted_answers.join(', ') }}
            </v-alert>

            <div class="muted mt-3">
              The primary correct answer must always be included.
            </div>
          </div>

          <v-textarea v-model="editForm.explanation" outlined dense rows="2" label="Explanation" />
          <div class="muted">
            Only image files already included in this ZIP can be selected. Apply edits, then save and revalidate the full list.
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer /><v-btn text @click="editDialog = false">
            Cancel
          </v-btn><v-btn color="primary" depressed @click="applyEdit">
            Apply edits
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="imageDialog" max-width="850" @input="onImageDialogChange">
      <v-card>
        <v-card-title>
          {{ imageTitle }}<v-spacer /><v-btn icon aria-label="Close image" @click="closeImage">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>
        <v-card-text class="image-view">
          <v-progress-circular v-if="imageLoading" indeterminate color="primary" />
          <v-alert v-else-if="imageError" type="error" text>
            {{ imageError }}
          </v-alert>
          <img v-else-if="imageUrl" :src="imageUrl" :alt="imageTitle" @error="imageError = 'Unable to display this image. Close and reopen the preview.'">
        </v-card-text>
      </v-card>
    </v-dialog>

    <v-dialog v-model="confirmDialog" max-width="470" :persistent="!!busy">
      <v-card>
        <v-card-title>{{ confirmTitle }}</v-card-title>
        <v-card-text>{{ confirmMessage }}</v-card-text>
        <v-card-actions>
          <v-spacer /><v-btn text :disabled="!!busy" @click="confirmDialog = false">
            Back
          </v-btn><v-btn :color="confirmAction === 'cancel' || confirmAction === 'remove' ? 'error' : 'primary'" depressed :loading="!!busy" @click="confirm">
            Confirm
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snack.show" :color="snack.color" :timeout="5000" bottom right>
      {{ snack.text }}
    </v-snackbar>
  </div>
</template>

<script>
import { loadGradeSubjects } from '~/utils/gradeSubjects'

const BASE = '/admin/question-zip-imports'
const clone = value => JSON.parse(JSON.stringify(value))
const blank = () => ({
  title: '',
  topic: '',
  description: '',
  category: '',
  medium: 'en',
  grade_id: null,
  al_stream: null,
  subject_id: null,
  exam_term_id: null,
  lesson_id: null,
  government_exam_id: null,
  government_exam_subject_id: null,
  shuffle_questions: false
})
const processing = status => ['queued', 'importing'].includes(status)
const numberId = value => value == null || value === '' ? null : Number(value)
const strings = value => typeof value === 'string' ? value : ''
const getAl = (grade) => {
  if (!grade) { return false }
  const category = String(grade.category || grade.type || grade.level || '').toLowerCase()
  const name = String(grade.name || '').toLowerCase()
  return category === 'al' || category === 'a/l' || category.includes('advanced') || /grade\s*(12|13)\b/i.test(name) || name.includes('advanced level') || name.includes('a/l')
}
const getGov = grade => Number(grade.id) === 10 || ['gov', 'government'].includes(String(grade.category || '').toLowerCase())

/*
|--------------------------------------------------------------------------
| Local Inline Image Component
| (Embedded — no separate file required)
|--------------------------------------------------------------------------
*/
const ZipInlineImage = {
  name: 'ZipInlineImage',

  props: {
    batchId: { type: [Number, String], required: true },
    questionNumber: { type: Number, required: true },
    optionKey: { type: String, default: null },
    path: { type: String, required: true },
    completed: { type: Boolean, default: false },
    alt: { type: String, default: 'Question image' }
  },

  data () {
    return {
      loading: false,
      error: false,
      imageUrl: '',
      objectUrl: '',
      requestId: 0,
      disposed: false
    }
  },

  computed: {
    requestKey () {
      return JSON.stringify([
        this.batchId,
        this.questionNumber,
        this.optionKey,
        this.path,
        this.completed
      ])
    }
  },

  watch: {
    requestKey () { this.loadImage() }
  },

  mounted () { this.loadImage() },

  beforeDestroy () {
    this.disposed = true
    this.requestId++
    this.releaseImage()
  },

  methods: {
    releaseImage () {
      if (this.objectUrl) { URL.revokeObjectURL(this.objectUrl) }
      this.objectUrl = ''
      this.imageUrl = ''
    },

    onImageError () {
      this.error = true
      this.releaseImage()
    },

    async loadImage () {
      if (this.disposed || !this.path || !this.batchId) { return }

      const requestId = ++this.requestId
      this.releaseImage()
      this.loading = true
      this.error = false

      const endpoint = BASE + '/' + encodeURIComponent(this.batchId)

      try {
        if (this.completed) {
          const params = { question_number: this.questionNumber }
          if (this.optionKey) { params.option_key = this.optionKey }

          const response = await this.$axios.$get(
            endpoint + '/stored-image',
            { params }
          )

          if (this.disposed || requestId !== this.requestId) { return }

          this.imageUrl = response.image_url || ''
          if (!this.imageUrl) { throw new Error('Image URL unavailable.') }
        } else {
          const blob = await this.$axios.$get(
            endpoint + '/image-preview',
            { params: { path: this.path }, responseType: 'blob' }
          )

          if (this.disposed || requestId !== this.requestId) { return }

          this.objectUrl = URL.createObjectURL(blob)
          this.imageUrl = this.objectUrl
        }
      } catch (error) {
        if (!this.disposed && requestId === this.requestId) {
          this.error = true
          this.releaseImage()
        }
      } finally {
        if (!this.disposed && requestId === this.requestId) {
          this.loading = false
        }
      }
    }
  },

  render (h) {
    const children = []

    if (this.loading) {
      children.push(
        h('div', { class: 'image-loading' }, [
          h('v-progress-circular', {
            props: { indeterminate: true, color: 'primary', size: 26 }
          }),
          h('span', 'Loading image...')
        ])
      )
    } else if (this.error) {
      children.push(
        h('div', { class: 'image-error' }, [
          h('v-icon', { props: { color: 'error', small: true } }, 'mdi-image-off-outline'),
          h('span', 'Unable to load image'),
          h('v-btn', {
            props: { xSmall: true, text: true, color: 'primary' },
            on: { click: this.loadImage }
          }, 'Retry')
        ])
      )
    } else if (this.imageUrl) {
      children.push(
        h('img', {
          class: 'actual-image',
          attrs: { src: this.imageUrl, alt: this.alt, loading: 'lazy' },
          on: { error: this.onImageError }
        })
      )
    }

    return h(
      'div',
      {
        class: [
          'zip-inline-image',
          this.optionKey ? 'option-image' : ''
        ]
      },
      children
    )
  }
}

export default {
  middleware: 'auth',

  components: {
    ZipInlineImage
  },

  data () {
    return {
      batch: null,
      file: null,
      dragging: false,
      uploadPercent: 0,
      busy: '',
      scopeLoading: false,
      loadingGrades: false,
      scopeEpoch: 0,
      quiz: blank(),
      baseline: '',
      rows: [],
      rowsDirty: false,
      grades: [],
      subjects: [],
      terms: [],
      lessons: [],
      governmentExams: [],
      governmentSubjects: [],
      streams: [
        { text: 'Biological Science', value: 'bio' },
        { text: 'Physical Science / Maths', value: 'maths' },
        { text: 'Technology', value: 'technology' },
        { text: 'Arts', value: 'arts' },
        { text: 'Commerce', value: 'commerce' }
      ],
      steps: ['Upload ZIP', 'Configure', 'Review', 'Readiness', 'Import'],
      rowFilters: [
        { text: 'All questions', value: 'all' },
        { text: 'Valid', value: 'valid' },
        { text: 'Invalid', value: 'invalid' },
        { text: 'Duplicate', value: 'duplicate' },
        { text: 'Not reviewed', value: 'unreviewed' },
        { text: 'With images', value: 'images' },
        { text: 'Single answer', value: 'single_answer' },
        { text: 'Multiple answers', value: 'multiple_answers' },
        { text: 'All answers accepted', value: 'all_answers' }
      ],
      rowFilter: 'all',
      search: '',
      rowPage: 1,
      pageSize: 10,
      editDialog: false,
      editForm: null,
      editKey: null,
      confirmDialog: false,
      confirmAction: '',
      removeKey: null,
      imageDialog: false,
      imageLoading: false,
      imageTitle: '',
      imageUrl: '',
      imageError: '',
      imageObjectUrl: '',
      imageEpoch: 0,
      acknowledge: false,
      uncertain: false,
      pollTimer: null,
      polling: false,
      pollFailures: 0,
      pollEpoch: 0,
      disposed: false,
      errorMessage: '',
      snack: { show: false, text: '', color: 'success' }
    }
  },
  computed: {
    isGovernment () { return this.quiz.category === 'government' },
    categoryLabel () { return this.isGovernment ? 'Government Exam' : 'School' },
    mediumLabel () { return { en: 'English', si: 'Sinhala', ta: 'Tamil' }[this.quiz.medium] || this.quiz.medium },
    selectedGrade () { return this.grades.find(g => Number(g.id) === Number(this.quiz.grade_id)) || null },
    isAl () { return !this.isGovernment && getAl(this.selectedGrade) },
    optionKeys () {
      const keys = this.batch && this.batch.validation_report && this.batch.validation_report.option_keys
      if (Array.isArray(keys) && keys.length) { return keys }
      const count = this.batch && this.batch.metadata && this.batch.metadata.options_per_question
      return Number(count) === 5 ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D']
    },
    schoolGrades () {
      const needsAl = this.optionKeys.length === 5
      return this.grades.filter(g => !getGov(g) && getAl(g) === needsAl)
    },
    configPayload () {
      const q = this.quiz
      return {
        category: q.category,
        title: q.title.trim(),
        topic: q.topic || null,
        description: q.description || null,
        medium: q.medium,
        shuffle_questions: Boolean(q.shuffle_questions),
        grade_id: this.isGovernment ? 10 : numberId(q.grade_id),
        subject_id: this.isGovernment ? null : numberId(q.subject_id),
        lesson_id: this.isGovernment ? null : numberId(q.lesson_id),
        exam_term_id: this.isGovernment ? null : numberId(q.exam_term_id),
        al_stream: !this.isGovernment && this.isAl ? q.al_stream || null : null,
        government_exam_id: this.isGovernment ? numberId(q.government_exam_id) : null,
        government_exam_subject_id: this.isGovernment ? numberId(q.government_exam_subject_id) : null
      }
    },
    configurationChanged () { return !!this.batch && JSON.stringify(this.configPayload) !== this.baseline },
    configurationReady () { return !!(this.batch && this.batch.quiz_configuration && !this.configurationChanged) },
    configurationValid () {
      const q = this.quiz
      if (!q.title.trim() || !['school', 'government'].includes(q.category) || !['si', 'en', 'ta'].includes(q.medium)) { return false }
      if (this.isGovernment) { return this.hasId(this.governmentExams, q.government_exam_id) && this.hasId(this.governmentSubjects, q.government_exam_subject_id) }
      return this.hasId(this.schoolGrades, q.grade_id) &&
        (!this.isAl || !!q.al_stream) && this.hasId(this.subjects, q.subject_id) &&
        (!q.exam_term_id || this.hasId(this.terms, q.exam_term_id)) && this.hasId(this.lessons, q.lesson_id)
    },
    report () { return (this.batch && this.batch.validation_report) || {} },
    readiness () { return this.report.readiness || {} },
    duplicateReport () { return this.report.database_duplicates || null },
    packageErrors () { return Array.isArray(this.report.errors) ? this.report.errors : [] },
    warningMessages () {
      const a = this.report.warnings || []
      const b = (this.duplicateReport && this.duplicateReport.warnings) || []
      return [...a, ...b].map(x => typeof x === 'string' ? x : JSON.stringify(x))
    },
    duplicateMatches () { return Object.values((this.duplicateReport && this.duplicateReport.matches) || {}).reduce((all, group) => all.concat(group || []), []) },
    imageChoices () { return Object.keys(this.report.image_files || {}) },
    processing () { return !!this.batch && processing(this.batch.status) },
    progress () { return (this.batch && this.batch.progress) || {} },
    currentStep () {
      if (!this.batch) { return 0 }
      if (this.processing || this.batch.status === 'completed') { return 4 }
      if (!this.configurationReady) { return 1 }
      if (this.batch.reviewed_questions !== this.batch.total_questions || this.rowsDirty) { return 2 }
      return 3
    },
    metrics () {
      if (!this.batch) { return [] }
      const b = this.batch
      return [
        { label: 'Questions', value: b.total_questions, icon: 'mdi-format-list-numbered', color: 'primary' },
        { label: 'Valid', value: b.valid_questions, icon: 'mdi-check-circle-outline', color: 'success' },
        { label: 'Invalid', value: b.invalid_questions, icon: 'mdi-alert-circle-outline', color: 'error' },
        { label: 'ZIP duplicates', value: b.duplicate_questions, icon: 'mdi-content-copy', color: 'warning' },
        { label: 'Reviewed', value: b.reviewed_questions + '/' + b.total_questions, icon: 'mdi-clipboard-check-outline', color: 'success' },
        { label: 'Image files', value: b.total_images, icon: 'mdi-image-multiple-outline', color: 'primary' }
      ]
    },
    filteredRows () {
      const term = String(this.search || '')
        .trim()
        .toLowerCase()

      return this.rows.filter((row) => {
        const d = this.rowData(row)
        const acceptedAnswers = this.rowAcceptedAnswers(row)

        if (this.rowFilter === 'unreviewed' && row.reviewed) {
          return false
        }

        if (
          this.rowFilter === 'images' &&
          !d.question_image &&
          !Object.values(d.option_images || {}).some(Boolean)
        ) {
          return false
        }

        if (
          ['valid', 'invalid', 'duplicate'].includes(this.rowFilter) &&
          row.status !== this.rowFilter
        ) {
          return false
        }

        if (
          this.rowFilter === 'single_answer' &&
          acceptedAnswers.length !== 1
        ) {
          return false
        }

        if (
          this.rowFilter === 'multiple_answers' &&
          acceptedAnswers.length <= 1
        ) {
          return false
        }

        if (
          this.rowFilter === 'all_answers' &&
          acceptedAnswers.length !== this.optionKeys.length
        ) {
          return false
        }

        return !term || [
          row.question_number,
          d.question_text,
          d.explanation,
          d.correct_answer,
          ...acceptedAnswers,
          ...Object.values(d.options || {}),
          ...(row.errors || [])
        ]
          .join(' ')
          .toLowerCase()
          .includes(term)
      })
    },
    pageCount () { return Math.max(1, Math.ceil(this.filteredRows.length / this.pageSize)) },
    pagedRows () { return this.filteredRows.slice((this.rowPage - 1) * this.pageSize, this.rowPage * this.pageSize) },
    unreviewedNumbers () { return this.rows.filter(r => r.status === 'valid' && !r.reviewed).map(r => Number(r.question_number)) },
    canReview () { return Boolean(this.batch && this.batch.can_edit && !this.busy && !this.rowsDirty && this.configurationReady && !this.scopeLoading && !this.uncertain) },
    canCheck () { return Boolean(this.canReview && !this.uncertain && this.batch.total_questions > 0 && this.batch.reviewed_questions === this.batch.total_questions) },
    canImport () { return Boolean(this.canCheck && this.batch.can_import && this.batch.status === 'ready' && this.readiness.passed) },
    readinessItems () {
      const b = this.batch || {}
      return [
        { label: 'Configuration saved', done: this.configurationReady },
        { label: 'All questions valid and unique', done: b.total_questions > 0 && b.valid_questions === b.total_questions && !b.duplicate_questions && !b.invalid_questions },
        { label: 'All questions reviewed', done: b.total_questions > 0 && b.reviewed_questions === b.total_questions },
        { label: 'Readiness passed', done: !!this.readiness.passed && !this.rowsDirty && this.configurationReady }
      ]
    },
    progressMetrics () {
      const p = this.progress
      return ['questions', 'images', 'options'].map(key => ({
        label: this.prettyStatus(key), value: ((p[key] || {}).imported == null ? (p[key] || {}).uploaded || 0 : p[key].imported) + ' / ' + ((p[key] || {}).total || 0)
      }))
    },
    confirmTitle () { return { import: 'Start background import?', cancel: 'Cancel this batch?', saveRows: 'Save revised questions?', remove: 'Remove this question?' }[this.confirmAction] || 'Confirm' },
    confirmMessage () {
      return {
        import: 'A new inactive draft quiz will be created. Questions and images will be saved but not published.',
        cancel: 'The batch will be cancelled and its extracted local files removed. This cannot be undone.',
        saveRows: 'The complete revised list and image manifest will replace the current version. All review approvals will be reset.',
        remove: 'Remove this question from the revised list? It will only be removed from the server after you save and revalidate.'
      }[this.confirmAction] || ''
    }
  },
  watch: {
    search () { this.rowPage = 1 },
    rowFilter () { this.rowPage = 1 },
    pageCount (n) { if (this.rowPage > n) { this.rowPage = n } },
    '$route.query.batch_id' (id) { if (id && (!this.batch || Number(id) !== Number(this.batch.id))) { this.loadBatch(id) } }
  },
  async mounted () {
    await this.loadGrades()
    if (this.$route.query.batch_id) { await this.loadBatch(this.$route.query.batch_id) }
  },
  beforeDestroy () {
    this.disposed = true
    this.scopeEpoch++
    this.pollEpoch++
    this.stopPolling()
    this.cleanupImage()
  },
  beforeRouteLeave (to, from, next) {
    if (this.busy) { this.notify('Please wait for the current request.', 'warning'); return next(false) }
    if ((this.rowsDirty || this.configurationChanged) && !window.confirm('Leave without saving changes?')) { return next(false) }
    next()
  },
  methods: {
    /*
    |--------------------------------------------------------------------------
    | Stored question number — sequential index for completed imports
    |--------------------------------------------------------------------------
    */
    storedQuestionNumber (row) {
      const ordered = this.rows
        .slice()
        .sort(
          (a, b) =>
            Number(a.question_number) -
            Number(b.question_number)
        )

      return ordered.findIndex(
        item => item.row_number === row.row_number
      ) + 1
    },

    extractRows (response) {
      let result = response
      for (let i = 0; i < 5; i++) {
        if (Array.isArray(result)) { return result }
        if (!result || typeof result !== 'object' || result.data === undefined) { break }
        result = result.data
      }
      return []
    },
    hasId (items, id) { return id != null && items.some(x => Number(x.id) === Number(id)) },
    endpoint (suffix = '', id = this.batch && this.batch.id) { return BASE + '/' + encodeURIComponent(id) + suffix },
    prettyStatus (s) { return String(s || 'unknown').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) },
    statusColor (s) { return ({ completed: 'success', ready: 'success', failed: 'error', cancelled: 'grey', importing: 'primary', queued: 'primary', review_required: 'warning', validating: 'info' })[s] || 'grey' },
    formatSize (n) { const b = Number(n) || 0; return b >= 1048576 ? (b / 1048576).toFixed(2) + ' MB' : b >= 1024 ? (b / 1024).toFixed(1) + ' KB' : b + ' B' },
    notify (text, color = 'success') { this.snack = { show: true, text, color } },
    handleError (error, fallback) {
      const response = error && error.response
      const data = response && response.data
      const messages = data && data.errors ? Object.values(data.errors).reduce((all, x) => all.concat(x), []).join(' ') : ''
      const message = messages || (data && typeof data.message === 'string' && data.message) || (response && response.status === 429 ? 'Too many requests. Please wait and retry.' : fallback)
      this.errorMessage = message
      this.notify(message, 'error')
    },
    async action (name, callback) {
      if (this.busy || this.disposed) { return false }
      this.busy = name
      this.errorMessage = ''
      try { await callback(); return true } catch (error) { this.handleError(error, error && error.message ? error.message : 'Unable to complete the request.'); return false } finally { this.busy = '' }
    },
    acceptBatch (response) {
      const batch = response && response.data
      if (!batch || !batch.id || typeof batch.status !== 'string') { throw new Error('Invalid batch response.') }
      this.batch = batch
      this.rows = clone(Array.isArray(batch.questions) ? batch.questions : [])
      this.rowsDirty = false
      this.acknowledge = false
      this.rowPage = Math.min(this.rowPage, this.pageCount)
      if (processing(batch.status)) { this.schedulePoll(3000) } else { this.stopPolling() }
      return batch
    },
    async loadGrades () {
      this.loadingGrades = true
      try { this.grades = this.extractRows(await this.$axios.$get('/admin/grades')) } catch (error) { this.handleError(error, 'Unable to load grades.') } finally { this.loadingGrades = false }
    },
    async hydrate () {
      const b = this.batch
      const c = b.quiz_configuration || {}
      const m = b.metadata || {}
      this.quiz = {
        ...blank(),
        title: c.title != null ? c.title : m.title || '',
        topic: c.topic != null ? c.topic : (b.quiz_configuration ? '' : m.topic || ''),
        description: c.description != null ? c.description : (b.quiz_configuration ? '' : m.description || ''),
        category: c.category || m.category || '',
        medium: c.medium || m.medium || 'en',
        grade_id: (c.category || m.category) === 'government' ? 10 : numberId(c.grade_id),
        al_stream: c.al_stream || (Array.isArray(c.al_streams) && c.al_streams[0]) || null,
        subject_id: numberId(c.subject_id),
        exam_term_id: numberId(c.exam_term_id),
        lesson_id: numberId(c.lesson_id),
        government_exam_id: numberId(c.government_exam_id),
        government_exam_subject_id: numberId(c.government_exam_subject_id),
        shuffle_questions: Boolean(c.shuffle_questions != null ? c.shuffle_questions : m.shuffle_questions)
      }
      this.subjects = []; this.terms = []; this.lessons = []; this.governmentExams = []; this.governmentSubjects = []
      this.baseline = JSON.stringify(this.configPayload)
      if (b.can_edit) { await this.loadScope() }
      this.baseline = JSON.stringify(this.configPayload)
    },
    async loadBatch (id) {
      if (!/^\d+$/.test(String(id))) { return this.notify('Invalid batch ID.', 'error') }
      await this.action('load', async () => {
        this.pollEpoch++
        this.stopPolling()
        this.acceptBatch(await this.$axios.$get(this.endpoint('', id)))
        this.uncertain = false
        await this.hydrate()
      })
    },
    async refreshBatch () {
      if ((this.rowsDirty || this.configurationChanged) && !window.confirm('Discard unsaved changes and refresh this batch?')) { return }
      if (this.batch) { await this.loadBatch(this.batch.id) }
    },
    async loadScope () {
      const epoch = ++this.scopeEpoch
      this.scopeLoading = true
      const assign = (key, value) => { if (!this.disposed && epoch === this.scopeEpoch) { this[key] = this.extractRows(value) } }
      try {
        if (this.isGovernment) {
          assign('governmentExams', await this.$axios.$get('/admin/government-exams', { params: { is_active: 1, per_page: 100 } }))
          if (epoch !== this.scopeEpoch) { return }
          if (this.quiz.government_exam_id) { assign('governmentSubjects', await this.$axios.$get('/admin/government-exam-subjects', { params: { government_exam_id: this.quiz.government_exam_id, is_active: 1, per_page: 100 } })) }
        } else if (this.quiz.grade_id && (!this.isAl || this.quiz.al_stream)) {
          assign('subjects', await loadGradeSubjects(this.$axios, this.quiz.grade_id, this.isAl ? this.quiz.al_stream : null))
          if (epoch !== this.scopeEpoch) { return }
          if (this.quiz.subject_id) {
            assign('terms', await this.$axios.$get('/admin/exam-terms'))
            if (epoch !== this.scopeEpoch) { return }
            const params = { grade_id: this.quiz.grade_id, subject_id: this.quiz.subject_id, is_active: 1, per_page: 100 }
            if (this.quiz.exam_term_id) { params.term_id = this.quiz.exam_term_id }
            assign('lessons', await this.$axios.$get('/admin/lessons', { params }))
          }
        }
      } catch (error) { if (epoch === this.scopeEpoch) { this.handleError(error, 'Unable to load selection data.') } } finally { if (epoch === this.scopeEpoch) { this.scopeLoading = false } }
    },
    async onGradeChange () { this.quiz.al_stream = null; await this.onStreamChange() },
    async onStreamChange () { this.quiz.subject_id = null; this.quiz.exam_term_id = null; this.quiz.lesson_id = null; this.subjects = []; this.terms = []; this.lessons = []; await this.loadScope() },
    async onSubjectChange () { this.quiz.exam_term_id = null; this.quiz.lesson_id = null; this.terms = []; this.lessons = []; await this.loadScope() },
    async onTermChange () { this.quiz.lesson_id = null; this.lessons = []; await this.loadScope() },
    async onGovernmentExamChange () { this.quiz.government_exam_subject_id = null; this.governmentSubjects = []; await this.loadScope() },
    chooseFile () { if (!this.busy && this.$refs.fileInput) { this.$refs.fileInput.click() } },
    onFileChange (event) { const file = event.target.files && event.target.files[0]; if (file) { this.selectFile(file) } event.target.value = '' },
    onDrop (event) { this.dragging = false; const files = event.dataTransfer && event.dataTransfer.files; if (!this.busy && files && files.length === 1) { this.selectFile(files[0]) } else if (files && files.length > 1) { this.notify('Select one ZIP file.', 'warning') } },
    selectFile (file) {
      if (!/\.zip$/i.test(file.name) || !file.size || file.size > 50 * 1024 * 1024) { return this.notify('Select a non-empty ZIP file up to 50 MB.', 'error') }
      this.file = file
    },
    async upload () {
      if (!this.file) { return }
      await this.action('upload', async () => {
        this.uploadPercent = 0
        const form = new FormData()
        form.append('zip_file', this.file, this.file.name)
        const response = await this.$axios.$post(BASE + '/upload', form, {
          onUploadProgress: (event) => { if (event.total) { this.uploadPercent = Math.min(100, Math.round(event.loaded * 100 / event.total)) } }
        })
        this.acceptBatch(response)
        this.file = null
        this.$router.replace({ query: { ...this.$route.query, batch_id: String(this.batch.id) } }).catch(() => {})
        await this.hydrate()
        this.notify('ZIP uploaded and validated.')
      })
    },
    async saveConfiguration () {
      if (!this.configurationValid || this.rowsDirty) { return }
      await this.action('configure', async () => {
        this.acceptBatch(await this.$axios.$put(this.endpoint('/configure'), this.configPayload))
        this.baseline = JSON.stringify(this.configPayload)
        this.notify('Configuration saved.')
      })
    },
    rowData (row) { const d = row && row.data; return d && typeof d === 'object' && !Array.isArray(d) ? d : {} },
    optionText (row, key) { return strings((this.rowData(row).options || {})[key]) },
    optionPath (row, key) { return (this.rowData(row).option_images || {})[key] || null },

    getAcceptedAnswers (data) {
      if (!data || typeof data !== 'object') {
        return []
      }

      const primary = data.correct_answer

      const source = Array.isArray(data.accepted_answers)
        ? data.accepted_answers
        : data.accepted_answers == null &&
          this.optionKeys.includes(primary)
          ? [primary]
          : []

      return this.optionKeys.filter(
        key => source.includes(key)
      )
    },

    rowAcceptedAnswers (row) {
      return this.getAcceptedAnswers(this.rowData(row))
    },

    validAcceptedAnswers (data) {
      if (!data || !this.optionKeys.includes(data.correct_answer)) {
        return false
      }

      const answers = data.accepted_answers

      return Array.isArray(answers) &&
        answers.length > 0 &&
        answers.length <= this.optionKeys.length &&
        new Set(answers).size === answers.length &&
        answers.every(key => this.optionKeys.includes(key)) &&
        answers.includes(data.correct_answer)
    },

    onPrimaryAnswerChange (key) {
      if (!this.editForm || !this.optionKeys.includes(key)) {
        return
      }

      const previousPrimary = this.editForm.correct_answer
      const currentAnswers = this.editForm.accepted_answers || []

      let answers

      if (
        currentAnswers.length === 0 ||
        (currentAnswers.length === 1 && currentAnswers[0] === previousPrimary)
      ) {
        answers = [key]
      } else {
        answers = [...currentAnswers, key]
      }

      this.$set(this.editForm, 'correct_answer', key)
      this.$set(
        this.editForm,
        'accepted_answers',
        this.optionKeys.filter(option => answers.includes(option))
      )
    },

    toggleAcceptedAnswer (key, checked) {
      if (!this.editForm || !this.optionKeys.includes(key)) {
        return
      }

      if (key === this.editForm.correct_answer) {
        return
      }

      let answers = [...(this.editForm.accepted_answers || [])]

      if (checked) {
        if (!answers.includes(key)) {
          answers.push(key)
        }
      } else {
        answers = answers.filter(answer => answer !== key)
      }

      const primary = this.editForm.correct_answer

      if (this.optionKeys.includes(primary) && !answers.includes(primary)) {
        answers.push(primary)
      }

      this.$set(
        this.editForm,
        'accepted_answers',
        this.optionKeys.filter(answer => answers.includes(answer))
      )
    },

    selectAllAcceptedAnswers () {
      if (!this.editForm) {
        return
      }

      this.$set(this.editForm, 'accepted_answers', [...this.optionKeys])
    },

    resetAcceptedAnswers () {
      if (!this.editForm) {
        return
      }

      const primary = this.editForm.correct_answer

      this.$set(
        this.editForm,
        'accepted_answers',
        this.optionKeys.includes(primary) ? [primary] : []
      )
    },

    makeEdit (row) {
      const d = this.rowData(row)

      const raw =
        row.raw_data &&
        typeof row.raw_data === 'object' &&
        !Array.isArray(row.raw_data)
          ? row.raw_data
          : {}

      const src = Object.keys(d).length ? d : raw
      const options = {}
      const optionImages = {}

      this.optionKeys.forEach((key) => {
        options[key] = strings((src.options || {})[key])
        optionImages[key] = (src.option_images || {})[key] || null
      })

      const correctAnswer = this.optionKeys.includes(src.correct_answer)
        ? src.correct_answer
        : null

      const acceptedAnswers = this.getAcceptedAnswers(src)

      if (correctAnswer && !acceptedAnswers.includes(correctAnswer)) {
        acceptedAnswers.push(correctAnswer)
      }

      return {
        question_number:
          row.question_number == null
            ? (src.question_number == null ? null : src.question_number)
            : row.question_number,
        question_text: strings(src.question_text),
        question_image: src.question_image || null,
        options,
        option_images: optionImages,
        correct_answer: correctAnswer,
        accepted_answers: this.optionKeys.filter(
          key => acceptedAnswers.includes(key)
        ),
        difficulty: ['easy', 'medium', 'hard'].includes(src.difficulty)
          ? src.difficulty
          : null,
        explanation: strings(src.explanation)
      }
    },
    editRow (row) { this.editKey = row.row_number; this.editForm = this.makeEdit(row); this.editDialog = true },
    applyEdit () {
      const form = this.editForm
      if (!form) { return }

      const number = Number(form.question_number)

      if (
        !Number.isInteger(number) ||
        number < 1 ||
        number > 500 ||
        !this.optionKeys.includes(form.correct_answer) ||
        !['easy', 'medium', 'hard'].includes(form.difficulty)
      ) {
        return this.notify(
          'Enter a valid question number, correct answer and difficulty.',
          'error'
        )
      }

      if (!this.validAcceptedAnswers(form)) {
        return this.notify(
          'Select valid accepted answers including the primary correct answer.',
          'error'
        )
      }

      if (
        this.rows.some(
          r =>
            r.row_number !== this.editKey &&
            Number(r.question_number) === number
        )
      ) {
        return this.notify('Question number already exists.', 'error')
      }

      if (!form.question_text.trim() && !form.question_image) {
        return this.notify('Question text or an image is required.', 'error')
      }

      if (
        this.optionKeys.some(
          key =>
            !form.options[key].trim() &&
            !form.option_images[key]
        )
      ) {
        return this.notify(
          'Every option requires text or an image.',
          'error'
        )
      }

      const index = this.rows.findIndex(r => r.row_number === this.editKey)
      if (index < 0) { return }

      const data = {
        ...clone(form),
        question_number: number,
        accepted_answers: this.optionKeys.filter(
          key => form.accepted_answers.includes(key)
        )
      }

      this.$set(this.rows, index, {
        ...this.rows[index],
        question_number: number,
        data,
        reviewed: false,
        localEdited: true
      })

      this.rowsDirty = true
      this.editDialog = false
    },
    removeRow (row) { if (this.rows.length > 1) { this.removeKey = row.row_number; this.ask('remove') } },
    discardRows () { this.rows = clone(this.batch.questions || []); this.rowsDirty = false; this.rowPage = 1 },
    async saveRows () {
      if (
        this.rows.some(
          r => r.status !== 'valid' && !r.localEdited
        )
      ) {
        return this.notify(
          'Edit or remove every invalid or duplicate question before saving.',
          'warning'
        )
      }

      const questions = this.rows.map(r => this.makeEdit(r))

      if (
        questions.some(
          q =>
            !Number.isInteger(Number(q.question_number)) ||
            Number(q.question_number) < 1 ||
            Number(q.question_number) > 500 ||
            !this.optionKeys.includes(q.correct_answer) ||
            !['easy', 'medium', 'hard'].includes(q.difficulty)
        )
      ) {
        return this.notify(
          'Correct invalid question numbers, answers and difficulty first.',
          'error'
        )
      }

      const invalidAnswerQuestion = questions.find(
        q => !this.validAcceptedAnswers(q)
      )

      if (invalidAnswerQuestion) {
        return this.notify(
          'Question ' +
            invalidAnswerQuestion.question_number +
            ': Invalid accepted answers.',
          'error'
        )
      }

      questions.forEach((q) => {
        q.question_number = Number(q.question_number)
        q.accepted_answers = this.optionKeys.filter(
          key => q.accepted_answers.includes(key)
        )
      })

      await this.action('questions', async () => {
        this.acceptBatch(
          await this.$axios.$put(
            this.endpoint('/questions'),
            { questions }
          )
        )
        this.notify(
          'Questions revalidated. Review approvals have been reset.'
        )
      })
    },
    async review (numbers, reviewed) {
      if (!this.canReview || !numbers.length) { return }
      await this.action('review', async () => {
        this.acceptBatch(await this.$axios.$post(this.endpoint('/review'), { question_numbers: numbers, reviewed }))
        this.notify('Review updated.')
      })
    },
    async checkReadiness (acknowledge) {
      if (!this.canCheck) { return }
      const payload = { acknowledge_warnings: acknowledge }
      if (acknowledge) { payload.readiness_signature = this.readiness.signature }
      await this.action('readiness', async () => {
        this.acceptBatch(await this.$axios.$post(this.endpoint('/readiness'), payload))
        this.notify(this.batch.can_import ? 'Ready for import.' : 'Review the readiness results.', this.batch.can_import ? 'success' : 'warning')
      })
    },
    async startImport () {
      if (!this.canImport) { return }
      await this.action('import', async () => {
        try {
          this.acceptBatch(await this.$axios.$post(this.endpoint('/import'), {}))
          this.uncertain = false
          this.notify('Import queued.')
        } catch (error) {
          const status = error.response && error.response.status
          this.uncertain = true
          try {
            this.acceptBatch(await this.$axios.$get(this.endpoint()))
            this.uncertain = false
          } catch (_) { /* keep the batch available for explicit refresh */ }
          if (
            this.uncertain ||
            (!this.processing && this.batch.status !== 'completed')
          ) {
            throw error
          }
          if (!status || status >= 500) { this.notify('Import status recovered.', 'info') }
        }
      })
    },
    schedulePoll (delay) {
      this.stopPolling()
      if (!this.disposed && this.processing) { this.pollTimer = setTimeout(() => this.poll(), delay) }
    },
    stopPolling () { if (this.pollTimer) { clearTimeout(this.pollTimer) } this.pollTimer = null },
    async poll () {
      if (this.disposed || !this.processing) { return }
      if (this.busy || this.polling) { return this.schedulePoll(3000) }
      const id = this.batch.id
      const epoch = this.pollEpoch
      this.polling = true
      try {
        const response = await this.$axios.$get(this.endpoint('/status', id))
        if (this.disposed || epoch !== this.pollEpoch || !this.batch || this.batch.id !== id) { return }
        const data = response && response.data
        if (!data || Number(data.id) !== Number(id)) { throw new Error('Invalid progress response.') }
        this.batch = { ...this.batch, ...data, can_import: false }
        this.pollFailures = 0
        if (processing(data.status)) { this.schedulePoll(3000) } else {
          this.stopPolling()
          const detail = await this.$axios.$get(this.endpoint('', id))
          if (this.disposed || epoch !== this.pollEpoch || !this.batch || this.batch.id !== id) { return }
          this.acceptBatch(detail)
          this.notify(data.status === 'completed' ? 'Import completed. Draft quiz saved.' : 'Import ' + data.status + '.', data.status === 'completed' ? 'success' : 'warning')
        }
      } catch (error) {
        if (!this.disposed && epoch === this.pollEpoch && this.batch && this.batch.id === id) {
          this.pollFailures++
          if (this.pollFailures === 1) { this.notify(this.processing ? 'Could not refresh progress. Retrying shortly.' : 'Import finished, but details could not be refreshed. Use Refresh status.', 'warning') }
          this.schedulePoll(10000)
        }
      } finally { this.polling = false }
    },
    ask (action) { this.confirmAction = action; this.confirmDialog = true },
    confirm () {
      const action = this.confirmAction
      this.confirmDialog = false
      if (action === 'remove') { this.rows = this.rows.filter(r => r.row_number !== this.removeKey); this.rowsDirty = true; return }
      if (action === 'saveRows') { return this.saveRows() }
      if (action === 'import') { return this.startImport() }
      if (action === 'cancel') {
        return this.action('cancel', async () => {
          const response = await this.$axios.$post(this.endpoint('/cancel'), {})
          this.acceptBatch(response)
          this.notify(response.cleanup_completed === false ? 'Cancelled, but file cleanup requires attention.' : 'Batch cancelled.', response.cleanup_completed === false ? 'warning' : 'success')
        })
      }
    },
    cleanupImage () {
      this.imageEpoch++
      if (this.imageObjectUrl) { URL.revokeObjectURL(this.imageObjectUrl) }
      this.imageObjectUrl = ''; this.imageUrl = ''; this.imageError = ''; this.imageLoading = false
    },
    closeImage () { this.imageDialog = false; this.cleanupImage() },
    onImageDialogChange (open) { if (!open) { this.cleanupImage() } },
    async openImage (row, key) {
      const path = key ? this.optionPath(row, key) : this.rowData(row).question_image
      if (!path) { return }
      this.cleanupImage()
      const epoch = this.imageEpoch; const id = this.batch.id
      this.imageTitle = 'Question ' + (row.question_number || row.row_number) + (key ? ' · Option ' + key : ' · Question image')
      this.imageDialog = true; this.imageLoading = true
      try {
        if (this.batch.status === 'completed') {
          const ordered = this.rows.slice().sort((a, b) => Number(a.question_number) - Number(b.question_number))
          const savedNumber = ordered.findIndex(r => r.row_number === row.row_number) + 1
          const params = { question_number: savedNumber }
          if (key) { params.option_key = key }
          const response = await this.$axios.$get(this.endpoint('/stored-image', id), { params })
          if (epoch !== this.imageEpoch || this.disposed) { return }
          this.imageUrl = response.image_url || ''
          if (!this.imageUrl) { throw new Error('Image URL missing') }
        } else {
          const blob = await this.$axios.$get(this.endpoint('/image-preview', id), { params: { path }, responseType: 'blob' })
          if (epoch !== this.imageEpoch || this.disposed) { return }
          this.imageObjectUrl = URL.createObjectURL(blob); this.imageUrl = this.imageObjectUrl
        }
      } catch (error) { if (epoch === this.imageEpoch) { this.imageError = 'Image is unavailable. Check the batch or retry the preview.' } } finally { if (epoch === this.imageEpoch) { this.imageLoading = false } }
    },
    newImport () {
      if (this.busy || ((this.rowsDirty || this.configurationChanged) && !window.confirm('Discard unsaved changes?'))) { return }
      this.pollEpoch++; this.stopPolling(); this.scopeEpoch++; this.scopeLoading = false; this.closeImage()
      this.batch = null; this.quiz = blank(); this.rows = []; this.rowsDirty = false; this.baseline = ''; this.file = null; this.uncertain = false; this.errorMessage = ''; this.rowFilter = 'all'; this.search = ''; this.rowPage = 1
      const query = { ...this.$route.query }; delete query.batch_id
      this.$router.replace({ query }).catch(() => {})
    }
  }
}
</script>

<style scoped>
/* =========================================
   ACCEPTED ANSWERS
========================================= */

.accepted-answer-panel {
  border: 1px solid rgba(100, 116, 139, 0.24);
  background: rgba(100, 116, 139, 0.04);
  border-radius: 12px;
  padding: 16px;
}

.accepted-answer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.accepted-answer-title {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 4px;
}

.accepted-answer-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.accepted-answer-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.accepted-answer-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 5px;
  min-height: 64px;
  padding: 10px;
  border: 1px solid rgba(100, 116, 139, 0.25);
  border-radius: 10px;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease;
}

.accepted-answer-item.selected {
  border-color: rgba(22, 163, 74, 0.5);
  background: rgba(22, 163, 74, 0.07);
}

.accepted-answer-option {
  font-weight: 700;
  font-size: 14px;
}

.accepted-answer-text {
  color: #16a34a;
  font-weight: 700;
}

.question-meta {
  flex-wrap: wrap;
  gap: 8px 16px;
}

@media (max-width: 600px) {
  .accepted-answer-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .accepted-answer-head {
    align-items: flex-start;
  }

  .accepted-answer-item {
    min-height: 58px;
    padding: 8px;
  }
}
</style>

<style scoped>
.zip-page{
  --surface:#fff;--soft:#f4f6fb;--line:#dde3ee;--ink:#172136;--dim:#5b677c;
  --accent:var(--v-primary-base,#2f5fd0);--tint:#eaf0ff;--ok:#146c47;--ok-bg:#e8f6ef;--bad:#c03939;
  max-width:1180px;margin:0 auto;padding:16px 8px 40px;color:var(--ink)
}
.theme--dark .zip-page{
  --surface:#1a2130;--soft:#222b3d;--line:#323d54;--ink:#e8edf7;--dim:#a3afc5;
  --tint:#253557;--ok:#7ddcae;--ok-bg:#173a2e;--bad:#ff8f8f
}
.page-head,.batch-header,.action-row,.upload-footer{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.page-head{margin-bottom:24px}
.page-head h1{font-size:clamp(24px,3vw,32px);font-weight:750;letter-spacing:-.5px;line-height:1.2}
.page-head p,.muted{color:var(--dim)}.page-head p{margin:6px 0 0}.muted{font-size:13px;line-height:1.55}
.head-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}

/* Stepper drawn as a connected rail */
.workflow{display:grid;grid-template-columns:repeat(5,1fr);margin-bottom:24px}
.workflow-step{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;font-size:13px;font-weight:600;color:var(--dim);text-align:center}
.workflow-step:not(:first-child)::before{content:"";position:absolute;top:16px;right:calc(50% + 22px);width:calc(100% - 44px);height:2px;background:var(--line)}
.workflow-step.current::before,.workflow-step.done::before{background:var(--accent)}
.step-icon{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--surface);border:2px solid var(--line)}
.workflow-step.current{color:var(--ink)}
.current .step-icon{border-color:var(--accent);background:var(--tint);box-shadow:0 0 0 4px var(--tint)}
.done .step-icon{border-color:var(--accent);background:var(--tint)}

.panel{background:var(--surface)!important;color:var(--ink)!important;border:1px solid var(--line);border-radius:14px!important}
.section-head{display:flex;align-items:center;gap:10px;margin-bottom:18px}.section-head.wrap{flex-wrap:wrap}
.section-head h2,.batch-title{font-size:19px;font-weight:700;margin:0;line-height:1.35}
.filename{overflow-wrap:anywhere}
.dropzone{padding:48px 20px;border:2px dashed var(--line);border-radius:12px;background:var(--soft);text-align:center;transition:border-color .2s,background .2s}
.dropzone:hover,.dropzone.dragging{border-color:var(--accent)}
.dropzone.dragging{background:var(--tint)}
.dropzone.disabled{opacity:.6;pointer-events:none}
.drop-title{font-size:20px;font-weight:700;margin:12px 0 4px;overflow-wrap:anywhere}
.upload-footer{margin-top:20px}

.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:1px;margin-top:18px;background:var(--line);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.metric{background:var(--soft);padding:14px}
.metric-number{font-size:24px;font-weight:700;line-height:1.25;margin:2px 0;font-variant-numeric:tabular-nums}
.saved-label{font-size:13px;color:var(--ok);font-weight:600}
.review-filters{display:grid;grid-template-columns:2fr 1fr;gap:12px;margin-bottom:18px}

.question-card{border:1px solid var(--line);border-radius:12px;padding:18px;margin-bottom:14px}
.question-card:focus-within{border-color:var(--accent)}
.question-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.number-pill{border-radius:8px;background:var(--tint);padding:4px 10px;font-weight:700}
.question-text{font-size:16px;font-weight:600;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;margin:14px 0}

/* ---- Question image section ---- */
.question-image-section{max-width:760px;margin:12px 0 18px}

.option-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:stretch}
.option{display:flex;align-items:flex-start;gap:10px;border:1px solid var(--line);border-radius:10px;padding:10px 12px;min-width:0}
.option.correct{border-color:var(--ok);background:var(--ok-bg)}
.option-key{display:grid;place-items:center;width:24px;height:24px;border-radius:6px;background:var(--soft);font-size:12px;font-weight:700;flex:none}
.option-content{display:flex;flex-direction:column;align-items:flex-start;flex:1;min-width:0;overflow-wrap:anywhere;white-space:pre-wrap}
.question-meta{display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:var(--dim);margin-top:12px}
.explanation,.scan-result{background:var(--soft);border-radius:10px;padding:12px;font-size:13px;line-height:1.6}
.explanation{margin-top:8px;white-space:pre-wrap;overflow-wrap:anywhere}
.review-action{display:flex;justify-content:flex-end;margin-top:8px}
.panel > .action-row.mt-4{position:sticky;bottom:0;z-index:2;background:var(--surface);border-top:1px solid var(--line);padding:12px 0}
.readiness-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:14px;margin-bottom:16px}
.readiness-grid > div{background:var(--soft);border-radius:10px;padding:12px}
.scan-result{margin-bottom:12px}
.match{padding:8px 10px;border-left:3px solid #d7a44a;margin-top:8px;background:var(--surface)}
.match.blocking{border-color:var(--bad)}
.empty-state{padding:32px;text-align:center;color:var(--dim)}
/* Dialogs render outside .zip-page, so these use neutral colors */
.edit-option{border-top:1px solid rgba(128,140,165,.3);padding-top:14px}
.image-view{display:flex;justify-content:center;align-items:center;min-height:120px;text-align:center}
.image-view img{max-width:100%;max-height:70vh;object-fit:contain;border-radius:8px;background:#fff}

@media(max-width:700px){
  .zip-page{padding:4px 0 24px}
  .workflow-step{font-size:11px}
  .option-grid,.readiness-grid,.review-filters{grid-template-columns:1fr}
  .metrics{grid-template-columns:repeat(2,minmax(0,1fr))}
  .question-image-section{max-width:100%}
}
@media(prefers-reduced-motion:reduce){.dropzone{transition:none}}
</style>

<!-- =========================================
     NON-SCOPED STYLES for ZipInlineImage
     (render()-created DOM needs non-scoped CSS)
========================================= -->
<style>
.zip-inline-image {
  width: 100%;
  margin: 12px 0;
  border: 1px solid rgba(128, 128, 128, 0.25);
  border-radius: 10px;
  overflow: hidden;
}

.zip-inline-image .actual-image {
  display: block;
  width: auto;
  max-width: 100%;
  max-height: 420px;
  object-fit: contain;
  margin: 0 auto;
}

.zip-inline-image.option-image {
  margin: 8px 0;
}

.zip-inline-image.option-image .actual-image {
  max-height: 240px;
}

.zip-inline-image .image-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100px;
  gap: 10px;
  font-size: 12px;
  opacity: 0.75;
}

.zip-inline-image .image-error {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 16px;
  font-size: 12px;
}
</style>
