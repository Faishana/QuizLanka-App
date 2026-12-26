<template>
  <div class="paper-review-page">
    <!-- PAGE HEADER -->
    <div class="page-head mb-6">
      <div>
        <div class="page-eyebrow">
          PAST PAPER MANAGEMENT
        </div>

        <h1 class="page-title">
          Review past paper
        </h1>

        <p class="page-subtitle">
          Configure, review and validate your imported past paper.
        </p>
      </div>

      <div class="head-actions">
        <v-btn
          outlined
          class="ghost-btn"
          :disabled="busy"
          @click="loadBatch"
        >
          <v-icon left small>
            mdi-refresh
          </v-icon>
          Refresh
        </v-btn>

        <v-btn
          outlined
          class="ghost-btn"
          :disabled="busy"
          @click="$router.push('/past-papers/past-paper-import-history')"
        >
          <v-icon left small>
            mdi-history
          </v-icon>
          Import history
        </v-btn>
      </div>
    </div>

    <!-- LOADING -->
    <div v-if="loading" class="loading-panel">
      <v-progress-circular
        indeterminate
        color="cyan"
        size="42"
      />

      <p class="mt-4">
        Loading past paper...
      </p>
    </div>

    <!-- ERROR -->
    <v-alert
      v-else-if="!batch"
      type="error"
      text
    >
      {{ pageError || 'Import batch not found.' }}

      <v-btn
        small
        outlined
        class="ml-3"
        @click="loadBatch"
      >
        Retry
      </v-btn>
    </v-alert>

    <template v-else>
      <!-- WORKFLOW -->
      <div class="workflow mb-6">
        <div
          v-for="(step, index) in workflowSteps"
          :key="step.title"
          class="workflow-step"
          :class="{
            'step-active': currentStep === index + 1,
            'step-done': currentStep > index + 1
          }"
        >
          <div class="step-number">
            <v-icon
              v-if="currentStep > index + 1"
              small
            >
              mdi-check
            </v-icon>

            <span v-else>{{ index + 1 }}</span>
          </div>

          <div>
            <div class="step-title">
              {{ step.title }}
            </div>
            <div class="step-sub">
              {{ step.description }}
            </div>
          </div>
        </div>
      </div>

      <!-- PAPER HEADER -->
      <v-card flat class="panel-card mb-5">
        <div class="paper-banner">
          <div class="paper-icon">
            <v-icon size="38" color="cyan">
              mdi-file-document-check-outline
            </v-icon>
          </div>

          <div class="paper-banner-content">
            <div class="paper-batch">
              IMPORT BATCH #{{ batch.id }}
            </div>

            <h2>
              {{ metadata.title || batch.original_filename }}
            </h2>

            <p>{{ batch.original_filename }}</p>

            <div class="paper-tags">
              <span>{{ metadata.year || '—' }}</span>
              <span>{{ categoryName }}</span>
              <span>{{ mediumName }}</span>
              <span>{{ metadata.time_limit_minutes || '—' }} min</span>
            </div>
          </div>

          <span
            class="status-tag"
            :class="'status-' + batch.status"
          >
            {{ statusLabel(batch.status) }}
          </span>
        </div>
      </v-card>

      <!-- STATISTICS -->
      <v-row dense class="mb-5">
        <v-col
          v-for="tile in statTiles"
          :key="tile.label"
          cols="6"
          md="3"
        >
          <div class="stat-tile" :class="tile.cls">
            <v-icon size="24">
              {{ tile.icon }}
            </v-icon>
            <div class="stat-value">
              {{ tile.value }}
            </div>
            <div class="stat-label">
              {{ tile.label }}
            </div>
          </div>
        </v-col>
      </v-row>

      <!-- ACTIVE BACKGROUND IMPORT -->
      <v-card
        v-if="isImportProcessing || importStateUnknown"
        flat
        class="panel-card import-status-card mb-5"
      >
        <div class="card-head">
          <span class="card-icon tone-cyan">
            <v-icon>mdi-cloud-upload-outline</v-icon>
          </span>

          <div>
            <div class="card-title">
              Background import
            </div>

            <div class="card-sub">
              {{ importStageLabel }}
            </div>
          </div>

          <v-spacer />

          <span class="status-tag status-importing">
            {{ importStateUnknown
              ? 'Checking status'
              : statusLabel(batch.status) }}
          </span>
        </div>

        <v-card-text>
          <div class="section-footer mb-3">
            <span class="muted">
              {{ importProgress && importProgress.message
                ? importProgress.message
                : 'Checking background import status...' }}
            </span>

            <strong class="import-percent">
              {{ importPercentage }}%
            </strong>
          </div>

          <v-progress-linear
            :value="importPercentage"
            :indeterminate="batch.status === 'queued' ||
              importStateUnknown"
            color="cyan"
            background-color="#303a4d"
            height="10"
            rounded
          />

          <v-alert
            v-if="importPollError"
            type="warning"
            text
            dense
            class="mt-4"
          >
            {{ importPollError }}
          </v-alert>

          <div class="section-footer mt-4">
            <div class="muted">
              Import continues on the server when you leave this page.
            </div>

            <v-btn
              outlined
              color="cyan"
              @click="openImportProgress"
            >
              <v-icon left small>
                mdi-progress-clock
              </v-icon>

              View progress
            </v-btn>
          </div>
        </v-card-text>
      </v-card>

      <!-- IMPORT COMPLETED -->
      <v-card
        v-else-if="isImportCompleted"
        flat
        class="panel-card import-success-card mb-5"
      >
        <v-card-text class="pa-5">
          <div class="import-result-header">
            <div class="import-result-icon result-success">
              <v-icon size="34" color="success">
                mdi-check-circle-outline
              </v-icon>
            </div>

            <div>
              <div class="card-title">
                Past paper imported successfully
              </div>

              <div class="card-sub mt-1">
                Past Paper #{{ importedPaperId }}
                · Import Batch #{{ batch.id }}
              </div>
            </div>
          </div>

          <v-row dense class="mt-4">
            <v-col
              v-for="row in importProgressRows"
              :key="row.label"
              cols="12"
              sm="4"
            >
              <div class="import-result-tile">
                <v-icon color="success" size="23">
                  {{ row.icon }}
                </v-icon>

                <div class="import-result-value">
                  {{ row.current }}/{{ row.total }}
                </div>

                <div class="muted">
                  {{ row.label }}
                </div>
              </div>
            </v-col>
          </v-row>

          <div class="section-footer mt-5">
            <v-btn
              depressed
              color="success"
              :disabled="!importedPaperId"
              @click="viewImportedPaper"
            >
              <v-icon left small>
                mdi-file-document-outline
              </v-icon>

              View imported paper
            </v-btn>
          </div>
        </v-card-text>
      </v-card>

      <!-- IMPORT FAILED -->
      <v-alert
        v-else-if="isImportFailed"
        type="error"
        text
        class="mb-5"
      >
        <strong>Past paper import failed</strong>

        <div class="mt-2">
          {{ batch.error_message ||
            'The background import could not be completed.' }}
        </div>

        <div class="mt-3">
          Check the import history before uploading the package again.
        </div>

        <v-btn
          small
          outlined
          color="error"
          class="mt-3"
          @click="$router.push('/past-papers/past-paper-import-history')"
        >
          View import history
        </v-btn>
      </v-alert>

      <!-- OTHER LOCKED BATCHES -->
      <v-alert
        v-else-if="!batch.can_edit"
        type="info"
        text
      >
        This batch is {{ statusLabel(batch.status).toLowerCase() }}.
        Editing is currently unavailable.
      </v-alert>

      <!-- EDITABLE PANELS -->
      <template v-if="batch.can_edit && !importStateUnknown">
        <!-- PAPER CONFIGURATION -->
        <v-card flat class="panel-card mb-5">
          <div class="card-head">
            <span class="card-icon tone-cyan">
              <v-icon>mdi-clipboard-text-outline</v-icon>
            </span>

            <div>
              <div class="card-title">
                Paper configuration
              </div>
              <div class="card-sub">
                Confirm where this past paper belongs.
              </div>
            </div>

            <v-spacer />

            <span
              v-if="batch.paper_configuration && !configDirty"
              class="status-tag status-ready"
            >
              <v-icon small color="success">
                mdi-check-circle
              </v-icon>
              Saved
            </span>
          </div>

          <v-card-text>
            <fieldset
              class="form-fieldset"
              :disabled="busy || !batch.can_edit"
            >
              <div class="group-title mb-3">
                Paper information
              </div>

              <v-row dense>
                <v-col cols="12" md="8">
                  <v-text-field
                    v-model="config.title"
                    label="Paper title *"
                    outlined
                    dense
                    maxlength="255"
                    hide-details
                    class="dark-field"
                  />
                </v-col>

                <v-col cols="12" md="4">
                  <v-select
                    v-model="config.examination_category"
                    :items="categories"
                    label="Examination category *"
                    item-text="text"
                    item-value="value"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    :disabled="Boolean(metadata.examination_category)"
                    @change="onCategoryChange"
                  />
                </v-col>

                <v-col cols="6" md="3">
                  <v-text-field
                    v-model.number="config.year"
                    label="Year *"
                    type="number"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                  />
                </v-col>

                <v-col cols="6" md="3">
                  <v-select
                    v-model="config.medium"
                    :items="mediums"
                    label="Medium *"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    :disabled="Boolean(metadata.medium)"
                  />
                </v-col>

                <v-col cols="6" md="3">
                  <v-text-field
                    v-model.number="config.paper_number"
                    label="Paper number"
                    type="number"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                  />
                </v-col>

                <v-col cols="6" md="3">
                  <v-text-field
                    v-model.number="config.time_limit_minutes"
                    label="Duration (minutes) *"
                    type="number"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                  />
                </v-col>

                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="config.paper_code"
                    label="Official paper code"
                    outlined
                    dense
                    maxlength="100"
                    hide-details
                    class="dark-field"
                  />
                </v-col>

                <v-col cols="12" md="6">
                  <v-text-field
                    :value="metadata.subject || metadata.subject_si || '—'"
                    label="Subject detected from ZIP"
                    readonly
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                  />
                </v-col>
              </v-row>

              <div class="group-title mt-5 mb-3">
                Classification
              </div>

              <v-row dense>
                <!-- SCHOOL GRADE -->
                <v-col v-if="!isGov" cols="12" md="6">
                  <v-select
                    v-model="config.grade_id"
                    :items="filteredGrades"
                    item-text="name"
                    item-value="id"
                    label="Grade *"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    @change="onGradeChange"
                  />
                </v-col>

                <!-- SCHOOL SUBJECT -->
                <v-col v-if="!isGov" cols="12" md="6">
                  <v-autocomplete
                    v-model="config.subject_id"
                    :items="subjects"
                    item-text="name"
                    item-value="id"
                    label="Subject *"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    :loading="loadingSubjects"
                    :disabled="!config.grade_id || loadingSubjects"
                    @change="onSubjectChange"
                  />
                </v-col>

                <!-- AUTOMATIC A/L STREAM ASSIGNMENT -->
                <v-col
                  v-if="isAl && config.subject_id && !loadingSubjects"
                  cols="12"
                >
                  <div class="auto-stream-panel">
                    <div class="d-flex align-center mb-3">
                      <v-icon color="cyan" size="22" class="mr-2">
                        mdi-source-branch
                      </v-icon>

                      <div class="group-title">
                        Applicable A/L streams
                      </div>

                      <v-spacer />

                      <span class="auto-stream-label">
                        Automatic
                      </span>
                    </div>

                    <template v-if="applicableAlStreams.length">
                      <div class="auto-stream-chips">
                        <v-chip
                          v-for="stream in applicableAlStreams"
                          :key="stream"
                          small
                          outlined
                          color="cyan"
                        >
                          <v-icon left small>
                            mdi-check-circle-outline
                          </v-icon>

                          {{ streamName(stream) }}
                        </v-chip>
                      </div>

                      <div class="muted mt-3">
                        This paper will be assigned to all applicable streams
                        of the selected subject. No separate import is required.
                      </div>
                    </template>

                    <v-alert
                      v-else
                      type="warning"
                      text
                      dense
                      class="mb-0"
                    >
                      Applicable streams could not be determined from the
                      subject data. Save the configuration to validate the
                      subject's stream assignments.
                    </v-alert>
                  </div>
                </v-col>

                <!-- GOVERNMENT EXAM -->
                <v-col v-if="isGov" cols="12" md="6">
                  <v-autocomplete
                    v-model="governmentExamId"
                    :items="governmentExams"
                    item-text="name"
                    item-value="id"
                    label="Government exam"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    @change="onGovernmentExamChange"
                  />
                </v-col>

                <!-- GOVERNMENT SUBJECT -->
                <v-col v-if="isGov" cols="12" md="6">
                  <v-autocomplete
                    v-model="config.government_exam_subject_id"
                    :items="governmentSubjects"
                    item-text="name"
                    item-value="id"
                    label="Government exam subject *"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    :loading="loadingSubjects"
                    :disabled="loadingSubjects"
                  />
                </v-col>

                <v-col cols="12">
                  <v-textarea
                    v-model="config.instructions"
                    label="Paper instructions"
                    outlined
                    dense
                    rows="4"
                    auto-grow
                    hide-details
                    class="dark-field"
                  />
                </v-col>
              </v-row>
            </fieldset>

            <div class="section-footer mt-5">
              <div class="muted">
                {{ isAl ? '5 answer options (A–E)' : '4 answer options (A–D)' }}
                · {{ stats.total_questions || 0 }} questions
              </div>

              <v-btn
                class="primary-btn"
                depressed
                :loading="action === 'configure'"
                :disabled="busy || loadingSubjects ||
                  !batch.can_edit || !configurationValid"
                @click="saveConfiguration"
              >
                <v-icon left small>
                  mdi-content-save-outline
                </v-icon>
                Save configuration
              </v-btn>
            </div>
          </v-card-text>
        </v-card>

        <!-- QUESTION REVIEW -->
        <v-card flat class="panel-card mb-5">
          <div class="card-head">
            <span class="card-icon tone-violet">
              <v-icon>mdi-table-check</v-icon>
            </span>

            <div>
              <div class="card-title">
                Review questions
              </div>
              <div class="card-sub">
                Verify questions, images and accepted answers.
              </div>
            </div>
          </div>

          <v-card-text>
            <!-- REVIEW PROGRESS -->
            <div class="progress-panel">
              <div class="section-footer mb-3">
                <div>
                  <div class="group-title">
                    Review progress
                  </div>

                  <div class="muted mt-1">
                    {{ stats.reviewed_questions || 0 }} of
                    {{ stats.total_questions || 0 }} questions reviewed
                  </div>
                </div>

                <strong class="progress-value">
                  {{ reviewProgress }}%
                </strong>
              </div>

              <v-progress-linear
                :value="reviewProgress"
                color="success"
                background-color="#303a4d"
                height="9"
                rounded
              />
            </div>

            <v-alert
              v-if="!configurationSaved && batch.can_edit"
              type="warning"
              text
              dense
              class="mt-4"
            >
              Save the paper configuration before reviewing questions.
            </v-alert>

            <v-alert
              v-if="stats.invalid_questions > 0"
              type="error"
              text
              dense
              class="mt-4"
            >
              All invalid questions must be corrected before importing.
              Invalid questions will not be skipped.
            </v-alert>

            <!-- FILTERS -->
            <div class="preview-toolbar mt-5">
              <div class="filter-tabs">
                <button
                  v-for="filter in filters"
                  :key="filter.value"
                  type="button"
                  class="filter-tab"
                  :class="{ 'filter-active': rowFilter === filter.value }"
                  @click="rowFilter = filter.value"
                >
                  {{ filter.label }} ({{ filter.count }})
                </button>
              </div>

              <v-text-field
                v-model="search"
                placeholder="Search questions..."
                prepend-inner-icon="mdi-magnify"
                outlined
                dense
                clearable
                hide-details
                class="dark-field preview-search"
              />
            </div>

            <!-- QUESTION TABLE -->
            <v-data-table
              :headers="headers"
              :items="filteredQuestions"
              :items-per-page="10"
              item-key="question_number"
              show-expand
              single-expand
              :expanded.sync="expanded"
              class="preview-table mt-4"
              :footer-props="{
                'items-per-page-options': [10, 25, 50]
              }"
              @item-expanded="onQuestionExpanded"
            >
              <template #[`item.question_text`]="{ item }">
                <div class="table-question">
                  {{ item.question_text || 'Image-based question' }}
                </div>
              </template>

              <template #[`item.correct_answer`]="{ item }">
                <div class="answer-group">
                  <span
                    v-for="key in acceptedKeys(item)"
                    :key="key"
                    class="answer-tag"
                  >
                    {{ key }}
                  </span>
                </div>

                <small
                  v-if="acceptedKeys(item).length > 1"
                  class="multiple-label"
                >
                  {{ item.answer_type === 'all_correct'
                    ? 'All options accepted'
                    : 'Multiple accepted' }}
                </small>
              </template>

              <template #[`item.images`]="{ item }">
                <span
                  v-if="imageCount(item)"
                  class="image-tag"
                >
                  <v-icon small>mdi-image-multiple-outline</v-icon>
                  {{ imageCount(item) }}
                </span>

                <span v-else class="muted">—</span>
              </template>

              <template #[`item.is_valid`]="{ item }">
                <span
                  class="status-tag"
                  :class="item.is_valid ? 'status-ready' : 'status-failed'"
                >
                  {{ item.is_valid ? 'Valid' : 'Invalid' }}
                </span>
              </template>

              <template #[`item.is_reviewed`]="{ item }">
                <span
                  class="status-tag"
                  :class="item.is_reviewed
                    ? 'status-ready'
                    : 'status-review_required'"
                >
                  {{ item.is_reviewed ? 'Reviewed' : 'Pending' }}
                </span>
              </template>

              <template #[`item.actions`]="{ item }">
                <v-btn
                  icon
                  small
                  color="cyan"
                  :disabled="!canReview"
                  aria-label="Edit question"
                  @click="openEditor(item)"
                >
                  <v-icon small>
                    mdi-pencil-outline
                  </v-icon>
                </v-btn>
              </template>

              <!-- EXPANDED QUESTION -->
              <template #expanded-item="{ headers, item }">
                <td :colspan="headers.length" class="expanded-cell">
                  <div class="expanded-question">
                    <div class="section-footer mb-4">
                      <div class="group-title">
                        Question {{ item.question_number }}
                      </div>

                      <span class="muted">
                        {{ item.difficulty }}
                      </span>
                    </div>

                    <div class="full-question">
                      {{ item.question_text }}
                    </div>

                    <!-- QUESTION IMAGE -->
                    <div
                      v-if="item.image_file"
                      class="image-preview-panel mt-4 mb-4"
                    >
                      <img
                        v-if="imageUrls[item.image_file]"
                        :src="imageUrls[item.image_file]"
                        alt="Question diagram"
                        class="question-image"
                      >

                      <v-progress-circular
                        v-else-if="imageLoading[item.image_file]"
                        indeterminate
                        color="cyan"
                        size="26"
                      />

                      <v-btn
                        v-else
                        small
                        outlined
                        @click="loadImage(item.image_file)"
                      >
                        <v-icon left small>
                          mdi-image-refresh-outline
                        </v-icon>
                        Load image
                      </v-btn>
                    </div>

                    <!-- ANSWER OPTIONS -->
                    <div class="options-grid mt-4">
                      <div
                        v-for="key in optionKeys(item)"
                        :key="key"
                        class="preview-option"
                        :class="{
                          'option-correct': acceptedKeys(item).includes(key)
                        }"
                      >
                        <span class="option-letter">{{ key }}</span>

                        <div class="option-content">
                          <div class="option-text">
                            {{ item.options[key].option_text }}
                          </div>

                          <div
                            v-if="item.options[key].image_file"
                            class="mt-2"
                          >
                            <img
                              v-if="imageUrls[item.options[key].image_file]"
                              :src="imageUrls[item.options[key].image_file]"
                              :alt="'Option ' + key"
                              class="option-image"
                            >

                            <v-progress-circular
                              v-else-if="imageLoading[item.options[key].image_file]"
                              indeterminate
                              color="cyan"
                              size="22"
                            />

                            <v-btn
                              v-else
                              small
                              outlined
                              @click="loadImage(item.options[key].image_file)"
                            >
                              Load image
                            </v-btn>
                          </div>
                        </div>

                        <v-icon
                          v-if="acceptedKeys(item).includes(key)"
                          color="success"
                          small
                        >
                          mdi-check-circle
                        </v-icon>
                      </div>
                    </div>

                    <!-- MULTIPLE ANSWERS -->
                    <div
                      v-if="acceptedKeys(item).length > 1"
                      class="notice-box mt-4"
                    >
                      <strong>
                        {{ item.answer_type === 'all_correct'
                          ? 'All options are accepted'
                          : 'Multiple accepted answers' }}
                      </strong>

                      <div class="mt-1">
                        Accepted options:
                        {{ acceptedKeys(item).join(', ') }}
                      </div>

                      <div v-if="item.official_marking_instruction">
                        Official marking:
                        {{ item.official_marking_instruction }}
                      </div>
                    </div>

                    <!-- EXPLANATION -->
                    <div
                      v-if="item.explanation"
                      class="explanation-box mt-4"
                    >
                      <strong>Explanation</strong>
                      <div class="mt-2 full-question">
                        {{ item.explanation }}
                      </div>
                    </div>

                    <!-- ERRORS -->
                    <v-alert
                      v-if="(item.validation_errors || []).length"
                      type="error"
                      text
                      dense
                      class="mt-4"
                    >
                      <div
                        v-for="(message, index) in item.validation_errors"
                        :key="index"
                      >
                        {{ message }}
                      </div>
                    </v-alert>

                    <!-- WARNINGS -->
                    <v-alert
                      v-if="(item.validation_warnings || []).length"
                      type="warning"
                      text
                      dense
                      class="mt-4"
                    >
                      <div
                        v-for="(message, index) in item.validation_warnings"
                        :key="index"
                      >
                        {{ message }}
                      </div>
                    </v-alert>

                    <div class="section-footer mt-4">
                      <v-btn
                        outlined
                        small
                        :disabled="!canReview"
                        @click="openEditor(item)"
                      >
                        <v-icon left small>
                          mdi-pencil-outline
                        </v-icon>
                        Edit question
                      </v-btn>

                      <v-btn
                        depressed
                        small
                        :color="item.is_reviewed ? 'warning' : 'success'"
                        :disabled="!canReview ||
                          (!item.is_valid && !item.is_reviewed)"
                        :loading="action === 'review-' + item.question_number"
                        @click="reviewQuestion(item)"
                      >
                        <v-icon left small>
                          {{ item.is_reviewed
                            ? 'mdi-undo'
                            : 'mdi-check-circle-outline' }}
                        </v-icon>

                        {{ item.is_reviewed
                          ? 'Undo review'
                          : 'Mark as reviewed' }}
                      </v-btn>
                    </div>
                  </div>
                </td>
              </template>
            </v-data-table>

            <div class="section-footer mt-5">
              <div class="muted">
                Review all questions before checking readiness.
              </div>

              <v-btn
                outlined
                color="success"
                :disabled="!canReview ||
                  stats.invalid_questions > 0 ||
                  allReviewed"
                @click="reviewAllDialog = true"
              >
                <v-icon left small>
                  mdi-check-all
                </v-icon>
                Mark all as reviewed
              </v-btn>
            </div>
          </v-card-text>
        </v-card>

        <!-- READINESS -->
        <v-card flat class="panel-card mb-5">
          <div class="card-head">
            <span class="card-icon tone-green">
              <v-icon>mdi-shield-check-outline</v-icon>
            </span>

            <div>
              <div class="card-title">
                Import readiness
              </div>
              <div class="card-sub">
                Run final validation before database import.
              </div>
            </div>
          </div>

          <v-card-text>
            <div
              v-for="item in readinessChecklist"
              :key="item.label"
              class="checklist-row"
            >
              <v-icon
                :color="item.done ? 'success' : 'grey'"
                size="21"
              >
                {{ item.done
                  ? 'mdi-check-circle'
                  : 'mdi-circle-outline' }}
              </v-icon>

              <span>{{ item.label }}</span>

              <v-spacer />

              <span :class="item.done ? 'text-green' : 'muted'">
                {{ item.done ? 'Completed' : 'Pending' }}
              </span>
            </div>

            <v-alert
              v-if="readiness && readiness.is_ready"
              type="success"
              text
              class="mt-4"
            >
              Readiness validation passed.

              <div class="mt-1">
                {{ readiness.statistics
                  ? readiness.statistics.verified_images
                  : 0 }} images verified successfully.
              </div>
            </v-alert>

            <v-alert
              v-if="readiness && !readiness.is_ready"
              type="error"
              text
              class="mt-4"
            >
              <strong>Readiness validation failed</strong>

              <div
                v-for="(message, index) in readiness.errors || []"
                :key="index"
                class="mt-1"
              >
                {{ message }}
              </div>
            </v-alert>

            <div class="section-footer mt-5">
              <v-btn
                outlined
                color="error"
                :disabled="busy || !batch.can_cancel"
                @click="cancelDialog = true"
              >
                <v-icon left small>
                  mdi-close-circle-outline
                </v-icon>
                Cancel batch
              </v-btn>

              <div class="head-actions">
                <v-btn
                  class="primary-btn"
                  depressed
                  :loading="action === 'readiness'"
                  :disabled="!canReview"
                  @click="checkReadiness"
                >
                  <v-icon left small>
                    mdi-shield-check-outline
                  </v-icon>
                  Check readiness
                </v-btn>

                <!-- START FINAL IMPORT -->
                <v-btn
                  v-if="batch.can_edit"
                  depressed
                  color="success"
                  :loading="action === 'confirm-import'"
                  :disabled="!canStartImport"
                  @click="confirmImportDialog = true"
                >
                  <v-icon left small>
                    mdi-database-import-outline
                  </v-icon>

                  Import past paper
                </v-btn>

                <!-- VIEW ACTIVE IMPORT -->
                <v-btn
                  v-else-if="isImportProcessing || importStateUnknown"
                  depressed
                  color="cyan"
                  @click="openImportProgress"
                >
                  <v-icon left small>
                    mdi-progress-clock
                  </v-icon>

                  View import progress
                </v-btn>

                <!-- COMPLETED IMPORT -->
                <v-btn
                  v-else-if="isImportCompleted && importedPaperId"
                  depressed
                  color="success"
                  @click="viewImportedPaper"
                >
                  <v-icon left small>
                    mdi-file-document-check-outline
                  </v-icon>

                  View imported paper
                </v-btn>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </template>
    </template>

    <!-- EDIT QUESTION DIALOG -->
    <v-dialog
      v-model="editDialog"
      max-width="900"
      :persistent="busy"
      scrollable
    >
      <v-card v-if="editForm" class="dialog-card">
        <v-card-title>
          Edit question {{ editForm.question_number }}

          <v-spacer />

          <v-btn
            icon
            :disabled="busy"
            @click="editDialog = false"
          >
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-divider />

        <v-card-text class="pt-5">
          <v-textarea
            v-model="editForm.question_text"
            label="Question text"
            outlined
            auto-grow
            rows="3"
            class="dark-field"
          />

          <div
            v-if="editForm.image_file"
            class="image-preview-panel mb-4"
          >
            <img
              v-if="imageUrls[editForm.image_file]"
              :src="imageUrls[editForm.image_file]"
              class="question-image"
              alt="Question diagram"
            >

            <v-btn
              v-else
              small
              outlined
              @click="loadImage(editForm.image_file)"
            >
              Load question image
            </v-btn>
          </div>

          <div class="group-title mb-3">
            Answer options
          </div>

          <div
            v-for="key in optionKeys(editForm)"
            :key="key"
            class="edit-option mb-3"
          >
            <v-textarea
              v-model="editForm.options[key].option_text"
              :label="'Option ' + key"
              outlined
              dense
              rows="1"
              auto-grow
              hide-details
              class="dark-field"
            />

            <div
              v-if="editForm.options[key].image_file"
              class="mt-3"
            >
              <img
                v-if="imageUrls[editForm.options[key].image_file]"
                :src="imageUrls[editForm.options[key].image_file]"
                class="option-image"
                :alt="'Option ' + key"
              >

              <v-btn
                v-else
                small
                outlined
                @click="loadImage(editForm.options[key].image_file)"
              >
                Load option image
              </v-btn>
            </div>
          </div>

          <v-row dense class="mt-3">
            <v-col cols="12" md="6">
              <v-select
                v-model="editForm.correct_answer"
                :items="optionKeys(editForm)"
                label="Primary correct answer"
                outlined
                dense
                class="dark-field"
                @change="onPrimaryAnswerChange"
              />
            </v-col>

            <v-col cols="12" md="6">
              <v-select
                v-model="editForm.difficulty"
                :items="difficulties"
                label="Difficulty"
                outlined
                dense
                class="dark-field"
              />
            </v-col>

            <v-col cols="12">
              <v-select
                v-model="editForm.accepted_answers"
                :items="optionKeys(editForm)"
                label="All accepted answers"
                multiple
                chips
                small-chips
                outlined
                dense
                class="dark-field"
              />
            </v-col>
          </v-row>

          <v-textarea
            v-model="editForm.explanation"
            label="Explanation"
            outlined
            auto-grow
            rows="3"
            class="dark-field"
          />

          <v-checkbox
            v-model="editForm.is_reviewed"
            label="I have verified this question and its answers"
            color="success"
            hide-details
            class="mt-0"
          />

          <div class="muted mt-3">
            Existing ZIP images are preserved when saving changes.
          </div>
        </v-card-text>

        <v-divider />

        <v-card-actions class="pa-4">
          <v-spacer />

          <v-btn
            text
            :disabled="busy"
            @click="editDialog = false"
          >
            Cancel
          </v-btn>

          <v-btn
            depressed
            class="primary-btn"
            :loading="action === 'save-question'"
            :disabled="!canReview"
            @click="saveQuestion"
          >
            <v-icon left small>
              mdi-content-save-outline
            </v-icon>
            Save question
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- REVIEW ALL DIALOG -->
    <v-dialog
      v-model="reviewAllDialog"
      max-width="460"
      :persistent="busy"
    >
      <v-card class="dialog-card">
        <v-card-title>Confirm question review</v-card-title>

        <v-card-text>
          You are about to mark all
          {{ stats.total_questions || 0 }} questions as reviewed.

          <v-alert type="warning" text dense class="mt-4">
            Continue only if you have checked every question,
            answer and attached image.
          </v-alert>
        </v-card-text>

        <v-card-actions class="pa-4">
          <v-spacer />

          <v-btn
            text
            :disabled="busy"
            @click="reviewAllDialog = false"
          >
            Cancel
          </v-btn>

          <v-btn
            depressed
            color="success"
            :disabled="!canReview"
            :loading="action === 'review-all'"
            @click="reviewAll"
          >
            Confirm review
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- CANCEL BATCH DIALOG -->
    <v-dialog
      v-model="cancelDialog"
      max-width="440"
      :persistent="busy"
    >
      <v-card class="dialog-card">
        <v-card-title>Cancel this import?</v-card-title>

        <v-card-text>
          This will cancel the batch and remove its temporary ZIP
          and extracted images. You will need to upload the file
          again to restart the import.
        </v-card-text>

        <v-card-actions class="pa-4">
          <v-spacer />

          <v-btn
            text
            :disabled="busy"
            @click="cancelDialog = false"
          >
            Keep batch
          </v-btn>

          <v-btn
            depressed
            color="error"
            :loading="action === 'cancel'"
            :disabled="busy"
            @click="cancelBatch"
          >
            Cancel batch
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- CONFIRM FINAL IMPORT DIALOG -->
    <v-dialog
      v-model="confirmImportDialog"
      max-width="520"
      :persistent="busy"
    >
      <v-card class="dialog-card">
        <v-card-title>
          <v-icon color="success" class="mr-3">
            mdi-database-import-outline
          </v-icon>

          Confirm past paper import
        </v-card-title>

        <v-divider />

        <v-card-text class="pt-5">
          <div class="group-title mb-2">
            {{ config.title }}
          </div>

          <div class="import-confirm-summary">
            <div class="checklist-row">
              <span>Questions</span>
              <v-spacer />
              <strong>{{ stats.total_questions || 0 }}</strong>
            </div>

            <div class="checklist-row">
              <span>Unique images</span>
              <v-spacer />
              <strong>{{ stats.total_images || 0 }}</strong>
            </div>

            <div class="checklist-row">
              <span>Answer options</span>
              <v-spacer />
              <strong>
                {{ (stats.total_questions || 0) * (isAl ? 5 : 4) }}
              </strong>
            </div>

            <div class="checklist-row">
              <span>Duration</span>
              <v-spacer />
              <strong>{{ config.time_limit_minutes }} min</strong>
            </div>

            <div
              v-if="isAl"
              class="checklist-row flex-wrap"
            >
              <span>Applicable A/L streams</span>

              <v-spacer />

              <div class="auto-stream-chips">
                <v-chip
                  v-for="stream in config.al_streams"
                  :key="stream"
                  color="cyan"
                  small
                  outlined
                >
                  {{ streamName(stream) }}
                </v-chip>

                <span
                  v-if="!config.al_streams.length"
                  class="muted"
                >
                  Assigned by server
                </span>
              </div>
            </div>
          </div>

          <v-alert
            type="success"
            text
            dense
            class="mt-4"
          >
            All questions have been reviewed and readiness
            validation has passed.
          </v-alert>

          <v-alert
            type="warning"
            text
            dense
          >
            This will save the past paper directly to the database.
            It may become available to students after import.

            <div class="mt-2">
              Editing and cancellation will be disabled while
              the background import is running.
            </div>

            <div v-if="isAl" class="mt-2">
              A single past paper will be created for all applicable
              streams of the selected subject.
            </div>
          </v-alert>
        </v-card-text>

        <v-divider />

        <v-card-actions class="pa-4">
          <v-spacer />

          <v-btn
            text
            :disabled="busy"
            @click="confirmImportDialog = false"
          >
            Cancel
          </v-btn>

          <v-btn
            depressed
            color="success"
            :disabled="!canStartImport"
            :loading="action === 'confirm-import'"
            @click="confirmImport"
          >
            <v-icon left small>
              mdi-database-import-outline
            </v-icon>

            Start import
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- BACKGROUND IMPORT PROGRESS DIALOG -->
    <v-dialog
      v-model="importProgressDialog"
      max-width="620"
      :persistent="action === 'confirm-import'"
    >
      <v-card class="dialog-card import-progress-dialog">
        <v-card-title class="import-dialog-header">
          <div class="import-dialog-icon">
            <v-icon
              size="30"
              :color="importProgressColor"
            >
              {{ isImportCompleted
                ? 'mdi-check-circle-outline'
                : isImportFailed
                  ? 'mdi-alert-circle-outline'
                  : 'mdi-cloud-upload-outline' }}
            </v-icon>
          </div>

          <div>
            <div class="card-title">
              {{ isImportCompleted
                ? 'Import completed'
                : isImportFailed
                  ? 'Import failed'
                  : 'Background import' }}
            </div>

            <div class="card-sub">
              Import Batch #{{ batchId }}
            </div>
          </div>

          <v-spacer />

          <v-btn
            icon
            :disabled="action === 'confirm-import'"
            @click="importProgressDialog = false"
          >
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-divider />

        <v-card-text class="pt-5">
          <div class="import-paper-title">
            {{ metadata.title || config.title }}
          </div>

          <div class="import-main-progress mt-5">
            <div class="section-footer mb-3">
              <div>
                <div class="group-title">
                  {{ importStageLabel }}
                </div>

                <div class="muted mt-1">
                  {{ importProgress && importProgress.message
                    ? importProgress.message
                    : 'Checking import status...' }}
                </div>
              </div>

              <strong
                class="import-percent"
                :class="{
                  'text-green': isImportCompleted
                }"
              >
                {{ importPercentage }}%
              </strong>
            </div>

            <v-progress-linear
              :value="importPercentage"
              :indeterminate="!isImportCompleted &&
                !isImportFailed &&
                (importStateUnknown ||
                  (batch && batch.status === 'queued'))"
              :color="importProgressColor"
              background-color="#303a4d"
              height="11"
              rounded
            />
          </div>

          <div class="import-progress-details mt-5">
            <div
              v-for="row in importProgressRows"
              :key="row.label"
              class="import-progress-row"
            >
              <div class="import-row-icon">
                <v-icon size="22" color="cyan">
                  {{ row.icon }}
                </v-icon>
              </div>

              <div class="import-row-content">
                <div class="section-footer mb-2">
                  <span>{{ row.label }}</span>

                  <strong>
                    {{ row.current }} / {{ row.total }}
                  </strong>
                </div>

                <v-progress-linear
                  :value="row.percentage"
                  :color="row.percentage === 100
                    ? 'success'
                    : 'cyan'"
                  background-color="#303a4d"
                  height="6"
                  rounded
                />
              </div>

              <v-icon
                v-if="row.percentage === 100"
                color="success"
                size="21"
              >
                mdi-check-circle
              </v-icon>
            </div>
          </div>

          <v-alert
            v-if="importPollError"
            type="warning"
            text
            dense
            class="mt-5"
          >
            {{ importPollError }}

            <v-btn
              small
              outlined
              class="mt-3"
              :disabled="importPolling"
              @click="startImportPolling"
            >
              Retry status check
            </v-btn>
          </v-alert>

          <v-alert
            v-if="isImportProcessing && !importPollError"
            type="info"
            text
            dense
            class="mt-5"
          >
            You can safely leave this page. Your import will
            continue in the background.
          </v-alert>

          <v-alert
            v-if="isImportCompleted"
            type="success"
            text
            class="mt-5"
          >
            All questions, options and images have been imported.

            <div class="mt-2">
              Past Paper ID: <strong>{{ importedPaperId }}</strong>
            </div>
          </v-alert>

          <v-alert
            v-if="isImportFailed"
            type="error"
            text
            class="mt-5"
          >
            {{ batch.error_message ||
              'Unable to complete the background import.' }}
          </v-alert>
        </v-card-text>

        <v-divider />

        <v-card-actions class="pa-4">
          <v-spacer />

          <template v-if="isImportCompleted">
            <v-btn
              text
              @click="importProgressDialog = false"
            >
              Close
            </v-btn>

            <v-btn
              depressed
              color="success"
              :disabled="!importedPaperId"
              @click="viewImportedPaper"
            >
              <v-icon left small>
                mdi-file-document-check-outline
              </v-icon>

              View imported paper
            </v-btn>
          </template>

          <template v-else-if="isImportFailed">
            <v-btn
              text
              @click="importProgressDialog = false"
            >
              Close
            </v-btn>

            <v-btn
              outlined
              color="error"
              @click="$router.push('/past-papers/past-paper-import-history')"
            >
              Import history
            </v-btn>
          </template>

          <template v-else>
            <v-btn
              text
              color="cyan"
              :disabled="action === 'confirm-import'"
              @click="importProgressDialog = false"
            >
              {{ isImportProcessing
                ? 'Continue in background'
                : 'Close' }}
            </v-btn>
          </template>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- NOTIFICATIONS -->
    <v-snackbar
      v-model="snack.show"
      :color="snack.color"
      :timeout="5000"
      bottom
    >
      {{ snack.text }}
    </v-snackbar>
  </div>
</template>

<script>
import { loadGradeSubjects } from '~/utils/gradeSubjects'

const API = '/admin/past-paper-imports'

const emptyConfig = () => ({
  examination_category: null,
  grade_id: null,
  subject_id: null,
  government_exam_subject_id: null,
  al_stream: null,
  al_streams: [],
  title: '',
  year: null,
  medium: 'si',
  paper_number: null,
  paper_code: '',
  time_limit_minutes: null,
  instructions: ''
})

export default {
  middleware: 'auth',

  data () {
    return {
      loading: true,
      loadingSubjects: false,
      action: null,
      pageError: '',
      batch: null,
      config: emptyConfig(),
      savedConfigFingerprint: null,

      grades: [],
      subjects: [],
      governmentExams: [],
      governmentSubjects: [],
      governmentExamId: null,
      subjectRequestId: 0,

      categories: [
        { text: 'Primary', value: 'primary' },
        { text: 'Grade 5 Scholarship', value: 'scholarship' },
        { text: 'Ordinary Level', value: 'ol' },
        { text: 'Advanced Level', value: 'al' },
        { text: 'Government Exams', value: 'gov' }
      ],

      streams: [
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

      difficulties: [
        { text: 'Easy', value: 'easy' },
        { text: 'Medium', value: 'medium' },
        { text: 'Hard', value: 'hard' }
      ],

      workflowSteps: [
        {
          title: 'Upload ZIP',
          description: 'Extract paper content'
        },
        {
          title: 'Configuration',
          description: 'Classify the paper'
        },
        {
          title: 'Review',
          description: 'Verify all questions'
        },
        {
          title: 'Readiness',
          description: 'Final validation'
        },
        {
          title: 'Import',
          description: 'Save to database'
        }
      ],

      headers: [
        {
          text: 'No.',
          value: 'question_number',
          width: '65px'
        },
        {
          text: 'Question',
          value: 'question_text',
          sortable: false
        },
        {
          text: 'Answer',
          value: 'correct_answer',
          width: '115px',
          sortable: false
        },
        {
          text: 'Images',
          value: 'images',
          width: '85px',
          sortable: false
        },
        {
          text: 'Validation',
          value: 'is_valid',
          width: '100px'
        },
        {
          text: 'Review',
          value: 'is_reviewed',
          width: '110px'
        },
        {
          text: '',
          value: 'actions',
          width: '45px',
          sortable: false
        },
        {
          text: '',
          value: 'data-table-expand',
          width: '45px'
        }
      ],

      search: '',
      rowFilter: 'all',
      expanded: [],

      imageUrls: {},
      imageLoading: {},
      imageGeneration: 0,
      destroyed: false,

      editDialog: false,
      editForm: null,
      reviewAllDialog: false,
      cancelDialog: false,

      readiness: null,

      // Background import
      confirmImportDialog: false,
      importProgressDialog: false,
      importProgress: null,
      importPollTimer: null,
      importPollGeneration: 0,
      importPollFailures: 0,
      importPolling: false,
      importPollError: '',
      importStateUnknown: false,

      snack: {
        show: false,
        text: '',
        color: 'success'
      }
    }
  },

  computed: {
    batchId () {
      const id = this.$route.query.id ||
        this.$route.query.batch_id ||
        this.$route.query.batchId

      return /^\d+$/.test(String(id || '')) &&
        Number(id) > 0
        ? Number(id)
        : null
    },

    endpoint () {
      return `${API}/${this.batchId}`
    },

    busy () {
      return this.loading || this.action !== null
    },

    metadata () {
      return (this.batch && this.batch.metadata) || {}
    },

    stats () {
      return (this.batch && this.batch.statistics) || {}
    },

    questions () {
      return this.batch && Array.isArray(this.batch.questions)
        ? this.batch.questions
        : []
    },

    isGov () {
      return this.config.examination_category === 'gov'
    },

    isAl () {
      return this.config.examination_category === 'al'
    },

    selectedSubject () {
      return this.subjects.find(subject =>
        Number(subject.id) === Number(this.config.subject_id)
      ) || null
    },

    applicableAlStreams () {
      if (!this.isAl || !this.config.subject_id) {
        return []
      }

      const subject = this.selectedSubject

      if (subject) {
        // Prefer the exact grade-specific assignment.
        const grades = Array.isArray(subject.grades)
          ? subject.grades
          : []

        const assignment = grades.find(grade =>
          Number(grade.id) === Number(this.config.grade_id)
        )

        if (assignment) {
          return this.normalizeStreams(
            assignment.al_streams
          )
        }

        // Support grade-specific pivot responses.
        if (
          subject.pivot &&
          Number(subject.pivot.grade_id) ===
            Number(this.config.grade_id)
        ) {
          return this.normalizeStreams(
            subject.pivot.al_streams
          )
        }
      }

      // Use the saved backend configuration when the
      // grade and subject have not changed.
      const saved = this.batch &&
        this.batch.paper_configuration

      if (
        saved &&
        Number(saved.grade_id) ===
          Number(this.config.grade_id) &&
        Number(saved.subject_id) ===
          Number(this.config.subject_id)
      ) {
        return this.normalizeStreams(saved.al_streams)
      }

      return []
    },

    filteredGrades () {
      const category =
        this.config.examination_category === 'scholarship'
          ? 'primary'
          : this.config.examination_category

      return this.grades.filter(grade =>
        grade.category === category &&
        grade.is_active !== false &&
        Number(grade.is_active) !== 0
      )
    },

    categoryName () {
      const category = this.categories.find(item =>
        item.value === this.config.examination_category
      )

      return category ? category.text : 'Unclassified'
    },

    mediumName () {
      const medium = this.mediums.find(item =>
        item.value === this.config.medium
      )

      return medium ? medium.text : '—'
    },

    configDirty () {
      return this.savedConfigFingerprint !==
        JSON.stringify(this.buildConfigPayload())
    },

    configurationSaved () {
      return Boolean(
        this.batch &&
        this.batch.paper_configuration &&
        !this.configDirty
      )
    },

    configurationValid () {
      const q = this.config

      if (
        !q.title ||
        !q.title.trim() ||
        !this.categories.some(item =>
          item.value === q.examination_category
        ) ||
        !['si', 'en', 'ta'].includes(q.medium) ||
        !Number.isInteger(Number(q.year)) ||
        Number(q.year) < 1900 ||
        Number(q.year) > 2100 ||
        !Number.isInteger(Number(q.time_limit_minutes)) ||
        Number(q.time_limit_minutes) < 1 ||
        Number(q.time_limit_minutes) > 600
      ) {
        return false
      }

      if (
        q.paper_number != null &&
        q.paper_number !== '' &&
        (
          !Number.isInteger(Number(q.paper_number)) ||
          Number(q.paper_number) < 1 ||
          Number(q.paper_number) > 255
        )
      ) {
        return false
      }

      if (this.isGov) {
        return this.governmentSubjects.some(item =>
          Number(item.id) ===
          Number(q.government_exam_subject_id)
        )
      }

      return Boolean(
        this.filteredGrades.some(item =>
          Number(item.id) === Number(q.grade_id)
        ) &&
        this.subjects.some(item =>
          Number(item.id) === Number(q.subject_id)
        )
      )
    },

    canReview () {
      return Boolean(
        this.batch &&
        this.batch.can_edit &&
        this.configurationSaved &&
        !this.busy &&
        !this.loadingSubjects
      )
    },

    allReviewed () {
      return Number(this.stats.total_questions) > 0 &&
        Number(this.stats.reviewed_questions) ===
        Number(this.stats.total_questions)
    },

    reviewProgress () {
      const total = Number(this.stats.total_questions) || 0
      const reviewed = Number(this.stats.reviewed_questions) || 0

      return total
        ? Math.min(100, Math.round(reviewed / total * 100))
        : 0
    },

    currentStep () {
      if (!this.batch) {
        return 1
      }

      if (this.batch.status === 'completed') {
        return 6
      }

      if (
        this.isImportProcessing ||
        this.batch.status === 'failed'
      ) {
        return 5
      }

      if (
        this.batch.status === 'ready' &&
        this.configurationSaved
      ) {
        return 4
      }

      return this.configurationSaved ? 3 : 2
    },

    isImportProcessing () {
      return Boolean(
        this.batch &&
        ['queued', 'importing'].includes(this.batch.status)
      )
    },

    isImportCompleted () {
      return Boolean(
        this.batch &&
        this.batch.status === 'completed'
      )
    },

    isImportFailed () {
      return Boolean(
        this.batch &&
        this.batch.status === 'failed'
      )
    },

    canStartImport () {
      return Boolean(
        this.batch &&
        this.batch.status === 'ready' &&
        this.batch.can_import === true &&
        this.configurationSaved &&
        this.configurationValid &&
        this.allReviewed &&
        Number(this.stats.invalid_questions) === 0 &&
        !this.busy &&
        !this.loadingSubjects &&
        !this.isImportProcessing &&
        !this.importStateUnknown
      )
    },

    importPercentage () {
      const percentage = Number(
        this.importProgress &&
        this.importProgress.percentage
      ) || 0

      return Math.max(0, Math.min(100, percentage))
    },

    importStageLabel () {
      const stage = this.importProgress &&
        this.importProgress.stage

      const labels = {
        queued: 'Waiting for background worker',
        validating: 'Validating import package',
        uploading_images: 'Uploading optimized images',
        saving_paper: 'Saving past paper',
        saving_questions: 'Saving questions and answers',
        finalizing: 'Finalizing database import',
        completed: 'Import completed successfully',
        failed: 'Import failed'
      }

      return labels[stage] || 'Preparing import'
    },

    importProgressRows () {
      const progress = this.importProgress || {}
      const images = progress.images || {}
      const questions = progress.questions || {}
      const options = progress.options || {}

      const rows = [
        {
          label: 'Image uploads',
          icon: 'mdi-cloud-upload-outline',
          current: Number(images.uploaded) || 0,
          total: Number(images.total) || 0
        },
        {
          label: 'Questions imported',
          icon: 'mdi-file-document-outline',
          current: Number(questions.imported) || 0,
          total: Number(questions.total) || 0
        },
        {
          label: 'Answer options',
          icon: 'mdi-format-list-checks',
          current: Number(options.imported) || 0,
          total: Number(options.expected) || 0
        }
      ]

      return rows.map(row => ({
        ...row,
        percentage: row.total > 0
          ? Math.max(
            0,
            Math.min(
              100,
              Math.round(row.current / row.total * 100)
            )
          )
          : this.isImportCompleted ? 100 : 0
      }))
    },

    importProgressColor () {
      if (this.isImportCompleted) {
        return 'success'
      }

      if (this.isImportFailed) {
        return 'error'
      }

      return 'cyan'
    },

    importedPaperId () {
      return this.batch
        ? this.batch.past_paper_id || null
        : null
    },

    statTiles () {
      return [
        {
          label: 'Total questions',
          value: this.stats.total_questions || 0,
          icon: 'mdi-help-box-outline',
          cls: 'tile-total'
        },
        {
          label: 'Valid questions',
          value: this.stats.valid_questions || 0,
          icon: 'mdi-check-circle-outline',
          cls: 'tile-valid'
        },
        {
          label: 'Extracted images',
          value: this.stats.total_images || 0,
          icon: 'mdi-image-multiple-outline',
          cls: 'tile-images'
        },
        {
          label: 'Reviewed questions',
          value: this.stats.reviewed_questions || 0,
          icon: 'mdi-clipboard-check-outline',
          cls: 'tile-reviewed'
        }
      ]
    },

    filters () {
      return [
        {
          label: 'All',
          value: 'all',
          count: this.questions.length
        },
        {
          label: 'Pending',
          value: 'pending',
          count: this.questions.filter(q => !q.is_reviewed).length
        },
        {
          label: 'Reviewed',
          value: 'reviewed',
          count: this.questions.filter(q => q.is_reviewed).length
        },
        {
          label: 'Invalid',
          value: 'invalid',
          count: this.questions.filter(q => !q.is_valid).length
        },
        {
          label: 'With images',
          value: 'images',
          count: this.questions.filter(q => this.imageCount(q)).length
        },
        {
          label: 'Multiple answers',
          value: 'multiple',
          count: this.questions.filter(q =>
            this.acceptedKeys(q).length > 1
          ).length
        }
      ]
    },

    filteredQuestions () {
      let rows = this.questions

      switch (this.rowFilter) {
        case 'pending':
          rows = rows.filter(q => !q.is_reviewed)
          break

        case 'reviewed':
          rows = rows.filter(q => q.is_reviewed)
          break

        case 'invalid':
          rows = rows.filter(q => !q.is_valid)
          break

        case 'images':
          rows = rows.filter(q => this.imageCount(q) > 0)
          break

        case 'multiple':
          rows = rows.filter(q => this.acceptedKeys(q).length > 1)
          break
      }

      const search = String(this.search || '')
        .trim()
        .toLowerCase()

      if (!search) {
        return rows
      }

      return rows.filter((q) => {
        const optionTexts = Object.values(q.options || {})
          .map(option => option.option_text)

        return [
          q.question_number,
          q.question_text,
          q.correct_answer,
          q.explanation,
          ...this.acceptedKeys(q),
          ...optionTexts
        ]
          .filter(value => value != null)
          .join(' ')
          .toLowerCase()
          .includes(search)
      })
    },

    readinessChecklist () {
      return [
        {
          label: 'ZIP package extracted',
          done: this.questions.length > 0
        },
        {
          label: 'Paper configuration saved',
          done: this.configurationSaved
        },
        {
          label: 'All questions valid',
          done: Number(this.stats.total_questions) > 0 &&
            Number(this.stats.invalid_questions) === 0 &&
            Number(this.stats.valid_questions) ===
            Number(this.stats.total_questions)
        },
        {
          label: 'All questions reviewed',
          done: this.allReviewed
        },
        {
          label: 'Final readiness validation',
          done: Boolean(
            this.batch &&
            this.batch.status === 'ready' &&
            this.configurationSaved
          )
        }
      ]
    }
  },

  watch: {
    batchId (newId, oldId) {
      if (newId === oldId) {
        return
      }

      this.stopImportPolling()
      this.clearImageCache()

      this.subjectRequestId++
      this.batch = null
      this.importProgress = null
      this.importStateUnknown = false
      this.importProgressDialog = false
      this.confirmImportDialog = false

      this.loadBatch()
    }
  },

  async mounted () {
    await this.loadBatch()
  },

  beforeDestroy () {
    this.destroyed = true
    this.subjectRequestId++

    this.stopImportPolling()
    this.clearImageCache()
  },

  beforeRouteLeave (to, from, next) {
    if (this.busy) {
      this.notify(
        'Please wait for the current operation.',
        'warning'
      )

      next(false)
      return
    }

    if (
      this.batch &&
      this.batch.can_edit &&
      this.configDirty &&
      !window.confirm('Discard unsaved configuration changes?')
    ) {
      next(false)
      return
    }

    next()
  },

  methods: {
    /* =========================
       API HELPERS
    ========================== */

    extractRows (response) {
      let result = response

      for (let i = 0; i < 5; i++) {
        if (Array.isArray(result)) {
          return result
        }

        if (!result || result.data === undefined) {
          break
        }

        result = result.data
      }

      return []
    },

    async loadAllPages (url, params = {}) {
      const rows = []
      let page = 1

      while (true) {
        const response = await this.$axios.$get(url, {
          params: {
            ...params,
            page,
            per_page: 100
          }
        })

        rows.push(...this.extractRows(response))

        const paginator = response.last_page
          ? response
          : response.data || {}

        const lastPage = Number(paginator.last_page || 1)

        if (page >= lastPage) {
          break
        }

        page++
      }

      return rows
    },

    /* =========================
       LOAD IMPORT BATCH
    ========================== */

    async loadBatch () {
      if (this.action || this.destroyed) {
        return
      }

      if (!this.batchId) {
        this.pageError = 'Missing or invalid import batch ID.'
        this.loading = false
        return
      }

      if (
        this.batch &&
        this.batch.can_edit &&
        this.configDirty &&
        !window.confirm('Discard unsaved configuration changes?')
      ) {
        return
      }

      this.stopImportPolling()

      this.loading = true
      this.pageError = ''
      this.importPollError = ''

      this.clearImageCache()
      this.expanded = []

      const batchId = this.batchId

      let loaded = false

      try {
        const response = await this.$axios.$get(
          `${API}/${batchId}`
        )

        if (
          this.destroyed ||
          batchId !== this.batchId
        ) {
          return
        }

        if (
          !response ||
          !response.data ||
          Number(response.data.id) !== batchId
        ) {
          throw new Error('Invalid import batch response.')
        }

        this.applyBatch(response.data)
        this.hydrateConfiguration()

        this.importStateUnknown = false

        if (this.batch.can_edit) {
          await this.loadGrades()

          if (this.isGov) {
            await this.loadGovernmentExams()
            await this.loadGovernmentSubjects()
          } else {
            await this.loadSubjects()
          }
        }

        loaded = true
      } catch (error) {
        if (this.destroyed) {
          return
        }

        this.pageError = this.errorMessage(
          error,
          'Unable to load the import batch.'
        )

        if (this.batch) {
          this.importStateUnknown = true

          this.$set(this.batch, 'can_edit', false)
          this.$set(this.batch, 'can_import', false)
          this.$set(this.batch, 'can_cancel', false)

          this.importPollError = this.pageError
        }

        this.notify(this.pageError, 'error')
      } finally {
        if (
          !this.destroyed &&
          batchId === this.batchId
        ) {
          this.loading = false

          if (
            loaded &&
            this.isImportProcessing
          ) {
            this.importProgressDialog = true
            this.startImportPolling()
          }
        }
      }
    },

    applyBatch (data) {
      this.batch = data

      const report = data.validation_report || {}

      this.readiness = data.status === 'ready'
        ? report.readiness_validation || null
        : null

      this.importProgress = data.progress || null
    },

    hydrateConfiguration () {
      const metadata = this.metadata
      const saved = this.batch.paper_configuration || {}

      this.config = {
        ...emptyConfig(),

        examination_category:
          metadata.examination_category || null,

        title: metadata.title || '',
        year: metadata.year || null,
        medium: metadata.medium || 'si',
        paper_number: metadata.paper_number || null,
        paper_code: metadata.paper_code || '',
        time_limit_minutes:
          metadata.time_limit_minutes || null,

        instructions: Array.isArray(metadata.instructions)
          ? metadata.instructions.join('\n')
          : metadata.instructions || '',

        ...saved,

        al_streams: this.normalizeStreams(
          saved.al_streams
        )
      }

      this.governmentExamId = null

      this.savedConfigFingerprint = this.batch.paper_configuration
        ? JSON.stringify(this.buildConfigPayload())
        : null
    },

    async refreshBatchData () {
      const response = await this.$axios.$get(this.endpoint)

      if (!response || !response.data ||
        Number(response.data.id) !== this.batchId) {
        throw new Error('Unable to verify the latest batch state.')
      }

      this.applyBatch(response.data)
    },

    /* =========================
       CLASSIFICATION DROPDOWNS
    ========================== */

    normalizeStreams (value) {
      let streams = value

      if (typeof streams === 'string') {
        try {
          streams = JSON.parse(streams)
        } catch (error) {
          return []
        }
      }

      if (!Array.isArray(streams)) {
        return []
      }

      const allowed = this.streams.map(item => item.value)

      return [...new Set(
        streams.filter(stream =>
          allowed.includes(stream)
        )
      )]
    },

    streamName (value) {
      const stream = this.streams.find(item =>
        item.value === value
      )

      return stream ? stream.text : value
    },

    async loadGrades () {
      this.grades = await this.loadAllPages('/admin/grades')
    },

    async loadSubjects () {
      const requestId = ++this.subjectRequestId

      this.loadingSubjects = false
      this.subjects = []

      if (
        this.isGov ||
        !this.config.grade_id
      ) {
        return
      }

      this.loadingSubjects = true

      try {
        const response = await loadGradeSubjects(
          this.$axios,
          this.config.grade_id,
          null
        )

        if (
          this.destroyed ||
          requestId !== this.subjectRequestId
        ) {
          return
        }

        this.subjects = this.extractRows(response)
      } catch (error) {
        if (
          !this.destroyed &&
          requestId === this.subjectRequestId
        ) {
          this.handleError(
            error,
            'Unable to load subjects.'
          )
        }
      } finally {
        if (
          !this.destroyed &&
          requestId === this.subjectRequestId
        ) {
          this.loadingSubjects = false
        }
      }
    },

    async loadGovernmentExams () {
      this.governmentExams = await this.loadAllPages(
        '/admin/government-exams',
        { is_active: 1 }
      )
    },

    async loadGovernmentSubjects () {
      const requestId = ++this.subjectRequestId

      this.loadingSubjects = true
      this.governmentSubjects = []

      try {
        const params = { is_active: 1 }

        if (this.governmentExamId) {
          params.government_exam_id = this.governmentExamId
        }

        const rows = await this.loadAllPages(
          '/admin/government-exam-subjects',
          params
        )

        if (requestId === this.subjectRequestId) {
          this.governmentSubjects = rows
        }
      } catch (error) {
        if (requestId === this.subjectRequestId) {
          this.handleError(
            error,
            'Unable to load government subjects.'
          )
        }
      } finally {
        if (requestId === this.subjectRequestId) {
          this.loadingSubjects = false
        }
      }
    },

    async onCategoryChange () {
      this.subjectRequestId++
      this.loadingSubjects = false

      this.config.grade_id = null
      this.config.subject_id = null
      this.config.al_stream = null
      this.config.al_streams = []
      this.config.government_exam_subject_id = null

      this.governmentExamId = null
      this.subjects = []
      this.governmentSubjects = []

      if (this.isGov) {
        try {
          await this.loadGovernmentExams()
          await this.loadGovernmentSubjects()
        } catch (error) {
          this.handleError(error, 'Unable to load government exams.')
        }
      }
    },

    onGradeChange () {
      this.config.al_stream = null
      this.config.al_streams = []
      this.config.subject_id = null

      this.loadSubjects()
    },

    onSubjectChange () {
      this.config.al_stream = null
      this.config.al_streams = []
    },

    onGovernmentExamChange () {
      this.config.government_exam_subject_id = null
      this.loadGovernmentSubjects()
    },

    /* =========================
       SAVE CONFIGURATION
    ========================== */

    buildConfigPayload () {
      const q = this.config

      return {
        examination_category: q.examination_category,

        grade_id: this.isGov
          ? null
          : q.grade_id || null,

        subject_id: this.isGov
          ? null
          : q.subject_id || null,

        government_exam_subject_id: this.isGov
          ? q.government_exam_subject_id || null
          : null,

        title: String(q.title || '').trim(),

        year: Number(q.year),

        medium: q.medium,

        paper_number: q.paper_number
          ? Number(q.paper_number)
          : null,

        paper_code:
          String(q.paper_code || '').trim() || null,

        time_limit_minutes:
          Number(q.time_limit_minutes),

        instructions:
          String(q.instructions || '').trim() || null
      }
    },

    async saveConfiguration () {
      if (
        this.busy ||
        !this.configurationValid ||
        !this.batch.can_edit
      ) {
        return
      }

      this.action = 'configure'

      try {
        const response = await this.$axios.$put(
          `${this.endpoint}/configure`,
          this.buildConfigPayload()
        )

        if (!response.data || !response.data.paper_configuration) {
          throw new Error('Invalid configuration response.')
        }

        this.applyBatch(response.data)

        this.config = {
          ...this.config,
          ...response.data.paper_configuration,

          al_streams: this.normalizeStreams(
            response.data.paper_configuration.al_streams
          )
        }

        this.savedConfigFingerprint = JSON.stringify(
          this.buildConfigPayload()
        )

        this.readiness = null

        this.notify('Paper configuration saved successfully.')
      } catch (error) {
        this.handleError(error, 'Unable to save configuration.')
      } finally {
        this.action = null
      }
    },

    /* =========================
       QUESTION HELPERS
    ========================== */

    optionKeys (question) {
      return Object.keys(question.options || {}).sort()
    },

    acceptedKeys (question) {
      if (Array.isArray(question.accepted_answers) &&
        question.accepted_answers.length) {
        return question.accepted_answers
      }

      return question.correct_answer
        ? [question.correct_answer]
        : []
    },

    imagePaths (question) {
      return [
        question.image_file,
        ...Object.values(question.options || {})
          .map(option => option.image_file)
      ].filter(Boolean)
    },

    imageCount (question) {
      return this.imagePaths(question).length
    },

    statusLabel (status) {
      return String(status || '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, letter => letter.toUpperCase())
    },

    /* =========================
       AUTHENTICATED IMAGE PREVIEW
    ========================== */

    onQuestionExpanded ({ item, value }) {
      if (value) {
        this.loadQuestionImages(item)
      }
    },

    async loadQuestionImages (question) {
      const paths = [...new Set(this.imagePaths(question))]

      await Promise.all(
        paths.map(path => this.loadImage(path))
      )
    },

    async loadImage (path) {
      if (
        !path ||
        this.destroyed ||
        this.imageUrls[path] ||
        this.imageLoading[path] ||
        !this.batch ||
        !['review_required', 'ready'].includes(this.batch.status)
      ) {
        return
      }

      const generation = this.imageGeneration

      this.$set(this.imageLoading, path, true)

      try {
        // Axios uses the existing authenticated session.
        const response = await this.$axios.$get(
          `${this.endpoint}/image`,
          {
            params: { path },
            responseType: 'blob'
          }
        )

        if (
          this.destroyed ||
          generation !== this.imageGeneration
        ) {
          return
        }

        if (!(response instanceof Blob) ||
          !/^image\//.test(response.type)) {
          throw new Error('Invalid image response.')
        }

        const objectUrl = URL.createObjectURL(response)

        this.$set(this.imageUrls, path, objectUrl)
      } catch (error) {
        if (!this.destroyed &&
          generation === this.imageGeneration) {
          this.notify(
            'Unable to load image: ' + path,
            'warning'
          )
        }
      } finally {
        if (!this.destroyed &&
          generation === this.imageGeneration) {
          this.$set(this.imageLoading, path, false)
        }
      }
    },

    clearImageCache () {
      this.imageGeneration++

      Object.values(this.imageUrls).forEach((url) => {
        URL.revokeObjectURL(url)
      })

      this.imageUrls = {}
      this.imageLoading = {}
    },

    /* =========================
       QUESTION EDITOR
    ========================== */

    openEditor (question) {
      if (!this.canReview) {
        return
      }

      this.editForm = JSON.parse(JSON.stringify(question))

      this.editForm.accepted_answers = [
        ...this.acceptedKeys(question)
      ]

      // An edited question must be verified again.
      this.editForm.is_reviewed = false

      this.editDialog = true

      this.loadQuestionImages(question)
    },

    onPrimaryAnswerChange (answer) {
      if (!this.editForm) {
        return
      }

      if (!this.editForm.accepted_answers.includes(answer)) {
        this.editForm.accepted_answers = [
          ...this.editForm.accepted_answers,
          answer
        ].sort()
      }

      this.editForm.is_reviewed = false
    },

    validateQuestion () {
      const q = this.editForm

      if (!q) {
        return false
      }

      if (!String(q.question_text || '').trim() && !q.image_file) {
        return this.fail('Question text or an image is required.')
      }

      const keys = this.optionKeys(q)

      if (!keys.includes(q.correct_answer)) {
        return this.fail('Select a valid correct answer.')
      }

      if (
        !q.accepted_answers.length ||
        !q.accepted_answers.includes(q.correct_answer) ||
        q.accepted_answers.some(key => !keys.includes(key))
      ) {
        return this.fail(
          'Accepted answers must include the primary correct answer.'
        )
      }

      for (const key of keys) {
        const option = q.options[key]

        if (
          !String(option.option_text || '').trim() &&
          !option.image_file
        ) {
          return this.fail(
            `Option ${key} requires text or an image.`
          )
        }
      }

      return true
    },

    async saveQuestion () {
      if (!this.canReview || !this.validateQuestion()) {
        return
      }

      const q = this.editForm
      const options = {}

      this.optionKeys(q).forEach((key) => {
        options[key] = {
          option_text:
            String(q.options[key].option_text || '').trim() || null
        }
      })

      const payload = {
        question_text:
          String(q.question_text || '').trim() || null,

        correct_answer: q.correct_answer,

        accepted_answers: [
          ...new Set(q.accepted_answers)
        ].sort(),

        difficulty: q.difficulty,

        explanation:
          String(q.explanation || '').trim() || null,

        options,
        is_reviewed: Boolean(q.is_reviewed)
      }

      this.action = 'save-question'

      try {
        const response = await this.$axios.$put(
          `${this.endpoint}/questions/${q.question_number}`,
          payload
        )

        this.applyQuestionResponse(response.data)

        this.editDialog = false
        this.editForm = null

        this.notify('Question updated successfully.')
      } catch (error) {
        this.handleError(error, 'Unable to save question.')
      } finally {
        this.action = null
      }
    },

    applyQuestionResponse (data) {
      if (
        !data ||
        Number(data.batch_id) !== this.batchId ||
        !data.question ||
        !data.statistics
      ) {
        throw new Error('Invalid question update response.')
      }

      const index = this.questions.findIndex(question =>
        Number(question.question_number) ===
        Number(data.question.question_number)
      )

      if (index === -1) {
        throw new Error('Updated question could not be found.')
      }

      this.$set(this.batch.questions, index, data.question)

      this.$set(this.batch, 'statistics', data.statistics)
      this.$set(this.batch, 'status', data.status)
      this.$set(this.batch, 'can_import', data.can_import === true)

      this.readiness = null
    },

    /* =========================
       INDIVIDUAL REVIEW
    ========================== */

    async reviewQuestion (question) {
      if (!this.canReview) {
        return
      }

      this.action = `review-${question.question_number}`

      try {
        const response = await this.$axios.$post(
          `${this.endpoint}/questions/${question.question_number}/review`,
          {
            is_reviewed: !question.is_reviewed
          }
        )

        this.applyQuestionResponse(response.data)

        this.notify(
          response.data.question.is_reviewed
            ? 'Question marked as reviewed.'
            : 'Question review removed.'
        )
      } catch (error) {
        this.handleError(error, 'Unable to update review status.')
      } finally {
        this.action = null
      }
    },

    /* =========================
       BULK REVIEW
    ========================== */

    async reviewAll () {
      if (!this.canReview ||
        Number(this.stats.invalid_questions) > 0) {
        return
      }

      this.action = 'review-all'

      try {
        const response = await this.$axios.$post(
          `${this.endpoint}/review-all`,
          { confirm_review: true }
        )

        if (!response.data || !Array.isArray(response.data.questions)) {
          throw new Error('Invalid review response.')
        }

        this.applyBatch(response.data)

        this.reviewAllDialog = false

        this.notify('All questions marked as reviewed.')
      } catch (error) {
        this.handleError(error, 'Unable to review all questions.')
      } finally {
        this.action = null
      }
    },

    /* =========================
       READINESS VALIDATION
    ========================== */

    async checkReadiness () {
      if (!this.canReview) {
        return
      }

      this.action = 'readiness'
      this.readiness = null

      try {
        const response = await this.$axios.$post(
          `${this.endpoint}/check-readiness`
        )

        if (!response.data ||
          typeof response.data.is_ready !== 'boolean') {
          throw new Error('Invalid readiness response.')
        }

        await this.refreshBatchData()

        this.readiness = response.data

        this.notify(
          response.data.is_ready
            ? 'Import readiness validation passed.'
            : 'Import readiness validation failed.',
          response.data.is_ready ? 'success' : 'warning'
        )
      } catch (error) {
        const response = error.response
        const data = response && response.data
          ? response.data.data
          : null

        if (response && response.status === 422 && data &&
          typeof data.is_ready === 'boolean') {
          this.readiness = data

          this.$set(this.batch, 'status', data.status)
          this.$set(this.batch, 'can_import', false)

          this.$set(this.batch, 'statistics', {
            ...this.stats,
            ...data.statistics
          })

          this.notify(
            'Readiness validation failed. Check the errors.',
            'warning'
          )
        } else {
          this.handleError(error, 'Unable to check readiness.')
        }
      } finally {
        this.action = null
      }
    },

    /* =========================
       BACKGROUND IMPORT
    ========================== */

    async confirmImport () {
      if (!this.canStartImport) {
        return
      }

      this.action = 'confirm-import'
      this.confirmImportDialog = false
      this.importProgressDialog = true
      this.importPollError = ''
      this.importStateUnknown = true

      try {
        const response = await this.$axios.$post(
          `${this.endpoint}/confirm`,
          {
            confirm_import: true
          },
          {
            timeout: 30000
          }
        )

        const data = response && response.data

        if (
          !data ||
          Number(data.batch_id) !== this.batchId ||
          !['queued', 'importing', 'completed'].includes(data.status)
        ) {
          throw new Error('Unable to verify import confirmation.')
        }

        this.applyImportProgress(data)

        this.importStateUnknown = false

        this.notify(
          'Past paper import started successfully.'
        )
      } catch (error) {
        /*
         * A network failure does not mean the server
         * failed to queue the import.
         *
         * Never automatically submit confirm again.
         */

        this.importPollError = this.errorMessage(
          error,
          'Unable to verify import confirmation.'
        ) + ' Checking the current server status.'

        this.importStateUnknown = true

        this.$set(this.batch, 'can_edit', false)
        this.$set(this.batch, 'can_import', false)
        this.$set(this.batch, 'can_cancel', false)

        this.notify(
          'Checking the latest import status before continuing.',
          'warning'
        )
      } finally {
        this.action = null

        if (
          !this.destroyed &&
          (this.isImportProcessing || this.importStateUnknown)
        ) {
          this.startImportPolling()
        }
      }
    },

    /* =========================
       APPLY SERVER PROGRESS
    ========================== */

    applyImportProgress (data) {
      if (
        !data ||
        !this.batch ||
        Number(data.batch_id) !== this.batchId ||
        Number(this.batch.id) !== this.batchId ||
        !data.progress ||
        typeof data.status !== 'string'
      ) {
        throw new Error('Invalid import progress response.')
      }

      const previousStatus = this.batch.status

      this.importProgress = data.progress

      this.$set(this.batch, 'status', data.status)
      this.$set(this.batch, 'progress', data.progress)

      this.$set(
        this.batch,
        'past_paper_id',
        data.past_paper_id || null
      )

      this.$set(
        this.batch,
        'can_edit',
        data.can_edit === true
      )

      this.$set(
        this.batch,
        'can_import',
        data.can_import === true
      )

      this.$set(
        this.batch,
        'can_cancel',
        data.can_cancel === true
      )

      this.$set(
        this.batch,
        'error_message',
        data.error_message || null
      )

      if (data.updated_at) {
        this.$set(
          this.batch,
          'updated_at',
          data.updated_at
        )
      }

      if (data.progress.questions) {
        this.$set(this.batch, 'statistics', {
          ...this.stats,
          imported_questions:
            Number(data.progress.questions.imported) || 0
        })
      }

      if (data.status !== 'ready') {
        this.readiness = null
      }

      if (
        ['queued', 'importing', 'completed', 'failed', 'cancelled']
          .includes(data.status)
      ) {
        this.editDialog = false
        this.reviewAllDialog = false
        this.cancelDialog = false
        this.confirmImportDialog = false
        this.expanded = []

        if (previousStatus !== data.status) {
          this.clearImageCache()
        }
      }
    },

    /* =========================
       START / STOP POLLING
    ========================== */

    startImportPolling () {
      if (
        this.destroyed ||
        !this.batchId ||
        (!this.isImportProcessing && !this.importStateUnknown)
      ) {
        return
      }

      this.stopImportPolling()

      this.importPollFailures = 0
      this.importPollError = ''

      const generation = this.importPollGeneration

      this.pollImportProgress(generation)
    },

    stopImportPolling () {
      this.importPollGeneration++

      if (this.importPollTimer !== null) {
        clearTimeout(this.importPollTimer)
        this.importPollTimer = null
      }

      this.importPolling = false
    },

    scheduleImportPoll (generation, delay = 3000) {
      if (
        this.destroyed ||
        generation !== this.importPollGeneration
      ) {
        return
      }

      if (this.importPollTimer !== null) {
        clearTimeout(this.importPollTimer)
      }

      this.importPollTimer = setTimeout(() => {
        this.importPollTimer = null
        this.pollImportProgress(generation)
      }, delay)
    },

    /* =========================
       FETCH LIVE PROGRESS
    ========================== */

    async pollImportProgress (generation) {
      if (
        this.destroyed ||
        generation !== this.importPollGeneration ||
        this.importPolling
      ) {
        return
      }

      const batchId = this.batchId
      const wasUnknown = this.importStateUnknown

      this.importPolling = true

      let nextDelay = 3000
      let continuePolling = false

      try {
        const response = await this.$axios.$get(
          `${API}/${batchId}/progress`,
          {
            timeout: 15000
          }
        )

        if (
          this.destroyed ||
          generation !== this.importPollGeneration ||
          batchId !== this.batchId
        ) {
          return
        }

        const data = response && response.data

        this.applyImportProgress(data)

        this.importPollFailures = 0
        this.importPollError = ''

        /*
         * The server may still report "ready" if the
         * confirmation request did not complete.
         *
         * Reload the full batch before enabling edits.
         */

        if (
          wasUnknown &&
          !['queued', 'importing', 'completed', 'failed', 'cancelled']
            .includes(data.status)
        ) {
          const latest = await this.$axios.$get(
            `${API}/${batchId}`,
            { timeout: 15000 }
          )

          if (
            this.destroyed ||
            generation !== this.importPollGeneration ||
            batchId !== this.batchId
          ) {
            return
          }

          if (
            !latest.data ||
            Number(latest.data.id) !== batchId
          ) {
            throw new Error('Unable to reload the import batch.')
          }

          this.applyBatch(latest.data)
          this.hydrateConfiguration()
        }

        this.importStateUnknown = false

        if (this.batch.status === 'completed') {
          this.notify(
            'Past paper imported successfully.'
          )

          return
        }

        if (this.batch.status === 'failed') {
          this.notify(
            this.batch.error_message ||
            'Past paper import failed.',
            'error'
          )

          return
        }

        if (this.batch.status === 'cancelled') {
          return
        }

        if (this.isImportProcessing) {
          continuePolling = true
          return
        }

        /*
         * No active import was found.
         * The admin may confirm again manually.
         */

        this.importProgressDialog = false

        this.notify(
          'No active import found. Review the latest batch status.',
          'warning'
        )
      } catch (error) {
        if (
          this.destroyed ||
          generation !== this.importPollGeneration ||
          batchId !== this.batchId
        ) {
          return
        }

        this.importPollFailures++

        const status = error.response &&
          error.response.status

        /*
         * Stop on authentication or permanent
         * permission/not-found errors.
         */

        if ([401, 403, 404].includes(status)) {
          this.importPollError = this.errorMessage(
            error,
            'Unable to access import progress.'
          )

          this.importStateUnknown = true

          this.$set(this.batch, 'can_edit', false)
          this.$set(this.batch, 'can_import', false)
          this.$set(this.batch, 'can_cancel', false)

          return
        }

        this.importPollError =
          'Unable to refresh progress. The import may still be ' +
          'running on the server.'

        /*
         * Gradually reduce polling frequency
         * when the connection is unstable.
         */

        nextDelay = Math.min(
          30000,
          3000 * 2 ** Math.min(this.importPollFailures, 4)
        )

        continuePolling = true
      } finally {
        if (
          !this.destroyed &&
          generation === this.importPollGeneration &&
          batchId === this.batchId
        ) {
          this.importPolling = false

          if (continuePolling) {
            this.scheduleImportPoll(
              generation,
              nextDelay
            )
          }
        }
      }
    },

    /* =========================
       OPEN PROGRESS DIALOG
    ========================== */

    openImportProgress () {
      this.importProgressDialog = true

      if (
        (this.isImportProcessing || this.importStateUnknown) &&
        !this.importPolling &&
        this.importPollTimer === null
      ) {
        this.startImportPolling()
      }
    },

    /* =========================
       VIEW IMPORTED PAPER
    ========================== */

    viewImportedPaper () {
      if (!this.isImportCompleted || !this.importedPaperId) {
        return
      }

      this.$router.push({
        path: '/past-papers/past-paper-questions',
        query: {
          id: this.importedPaperId
        }
      })
    },

    /* =========================
       CANCEL IMPORT BATCH
    ========================== */

    async cancelBatch () {
      if (this.busy || !this.batch.can_cancel) {
        return
      }

      this.action = 'cancel'
      let cancelled = false

      try {
        const response = await this.$axios.$post(
          `${this.endpoint}/cancel`
        )

        if (!response.data || response.data.status !== 'cancelled') {
          throw new Error('Unable to verify batch cancellation.')
        }

        this.clearImageCache()

        this.$set(this.batch, 'status', 'cancelled')
        this.$set(this.batch, 'can_edit', false)
        this.$set(this.batch, 'can_cancel', false)
        this.$set(this.batch, 'can_import', false)

        this.cancelDialog = false
        cancelled = true

        this.notify(
          response.cleanup_pending
            ? 'Batch cancelled. Temporary file cleanup is pending.'
            : 'Import batch cancelled successfully.',
          response.cleanup_pending ? 'warning' : 'success'
        )
      } catch (error) {
        this.handleError(error, 'Unable to cancel the batch.')
      } finally {
        this.action = null
      }

      if (cancelled) {
        this.$router.push('/past-papers/past-paper-import-history')
      }
    },

    /* =========================
       NOTIFICATIONS
    ========================== */

    notify (text, color = 'success') {
      this.snack = {
        show: true,
        text,
        color
      }
    },

    fail (message) {
      this.notify(message, 'error')
      return false
    },

    errorMessage (error, fallback) {
      const response = error && error.response
      const data = response && response.data

      if (response && response.status === 401) {
        return 'Your session has expired. Please sign in again.'
      }

      if (response && response.status === 403) {
        return 'You do not have permission to manage this import.'
      }

      if (data && data.errors) {
        const messages = Object.values(data.errors)
          .reduce((all, item) => all.concat(item), [])

        return messages.join(' ') || data.message || fallback
      }

      return (data && data.message) ||
        (!response && error && error.message) ||
        fallback
    },

    handleError (error, fallback) {
      const status = error.response && error.response.status

      if (status === 409 || !status || status >= 500) {
        // A failed response does not guarantee that a write failed.
        // Require refresh before further editing.
        if (this.batch) {
          this.$set(this.batch, 'can_edit', false)
          this.$set(this.batch, 'can_import', false)
        }

        this.editDialog = false
        this.reviewAllDialog = false
        this.cancelDialog = false

        this.notify(
          this.errorMessage(error, fallback) +
          ' Refresh the batch before continuing.',
          'warning'
        )

        return
      }

      this.notify(
        this.errorMessage(error, fallback),
        'error'
      )
    }
  }
}
</script>

<style scoped>
/* =========================
   AUTOMATIC STREAM ASSIGNMENT
========================== */

.auto-stream-panel {
  padding: 16px;
  border: 1px solid rgba(34, 211, 238, 0.18);
  background: rgba(34, 211, 238, 0.04);
  border-radius: 10px;
}

.auto-stream-chips {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.auto-stream-label {
  color: var(--ql-accent, #22d3ee);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.auto-stream-panel .muted {
  font-size: 12px;
  line-height: 1.6;
}

.auto-stream-panel .v-chip {
  font-weight: 500;
}
</style>

<style scoped>
.past-paper-review-page,
.paper-review-page {
  --panel: #151e2e;
  --surface: #101827;
  --border: #2a3548;
  --muted: #94a3b8;
  --heading: #f1f5f9;
  --cyan: #22d3ee;

  color: var(--heading);
  padding-bottom: 32px;
  min-height: 100vh;
}

/* PAGE HEADER */

.page-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 20px;
}

.page-eyebrow {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 2px;
  color: var(--cyan);
  margin-bottom: 7px;
}

.page-title {
  font-size: 30px;
  font-weight: 750;
  letter-spacing: -0.8px;
  line-height: 1.3;
}

.page-subtitle {
  font-size: 13px;
  color: var(--muted);
  margin: 8px 0 0;
}

.head-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
}

.ghost-btn {
  border-color: #344155 !important;
  color: #cbd5e1 !important;
  border-radius: 8px;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}

.primary-btn {
  background: #0891b2 !important;
  color: #fff !important;
  border-radius: 8px;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 650;
}

/* WORKFLOW */

.workflow {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.workflow-step {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 17px;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 12px;
}

.step-number {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 35px;
  height: 35px;
  flex-shrink: 0;
  border-radius: 10px;
  background: #263247;
  color: #94a3b8;
  font-weight: 700;
  font-size: 13px;
}

.step-title {
  font-size: 13px;
  font-weight: 700;
  color: #cbd5e1;
}

.step-sub {
  font-size: 11px;
  color: var(--muted);
  margin-top: 4px;
}

.step-active {
  border-color: #0891b2;
  background: rgba(8, 145, 178, 0.08);
}

.step-active .step-number {
  background: #0891b2;
  color: white;
}

.step-done .step-number {
  background: rgba(34, 197, 94, 0.13);
  color: #4ade80;
}

.step-done .step-number .v-icon {
  color: #4ade80;
}

/* PANELS */

.panel-card {
  background: var(--panel) !important;
  border: 1px solid var(--border);
  border-radius: 14px !important;
  color: var(--heading) !important;
  overflow: hidden;
}

.card-head {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 20px 22px 14px;
}

.card-icon {
  width: 43px;
  height: 43px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.tone-cyan {
  background: rgba(34, 211, 238, 0.11);
}

.tone-cyan .v-icon {
  color: #22d3ee;
}

.tone-violet {
  background: rgba(167, 139, 250, 0.12);
}

.tone-violet .v-icon {
  color: #a78bfa;
}

.tone-green {
  background: rgba(34, 197, 94, 0.12);
}

.tone-green .v-icon {
  color: #4ade80;
}

.card-title {
  font-size: 16px;
  font-weight: 700;
  color: #f1f5f9;
}

.card-sub {
  color: var(--muted);
  font-size: 12px;
  margin-top: 4px;
}

.panel-card > .v-card__text {
  padding: 16px 22px 22px;
  color: #cbd5e1;
}

/* PAPER BANNER */

.paper-banner {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;
  padding: 24px;
  background: linear-gradient(
    110deg,
    rgba(8, 145, 178, 0.13),
    transparent 75%
  );
}

.paper-icon {
  width: 76px;
  height: 76px;
  border-radius: 18px;
  background: rgba(34, 211, 238, 0.08);
  border: 1px solid rgba(34, 211, 238, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
}

.paper-banner-content {
  flex: 1;
  min-width: 220px;
  overflow-wrap: anywhere;
}

.paper-batch {
  font-size: 10px;
  font-weight: 800;
  color: var(--cyan);
  letter-spacing: 1.5px;
  margin-bottom: 7px;
}

.paper-banner h2 {
  font-size: 21px;
  line-height: 1.5;
  font-weight: 700;
}

.paper-banner p {
  font-size: 12px;
  color: var(--muted);
  margin: 5px 0 12px;
}

.paper-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.paper-tags span {
  font-size: 11px;
  padding: 5px 10px;
  background: #202c3e;
  border: 1px solid #344155;
  border-radius: 6px;
  color: #cbd5e1;
}

/* STATISTICS */

.stat-tile {
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 19px;
}

.stat-value {
  font-size: 29px;
  font-weight: 750;
  color: #f8fafc;
  margin-top: 9px;
}

.stat-label {
  font-size: 12px;
  color: var(--muted);
  margin-top: 3px;
}

.tile-total .v-icon {
  color: #38bdf8;
}

.tile-valid .v-icon {
  color: #4ade80;
}

.tile-images .v-icon {
  color: #a78bfa;
}

.tile-reviewed .v-icon {
  color: #2dd4bf;
}

/* FORMS */

.form-fieldset {
  border: 0;
  padding: 0;
  min-width: 0;
}

.group-title {
  color: #e2e8f0;
  font-size: 13px;
  font-weight: 700;
}

.dark-field {
  font-size: 13px;
}

.dark-field ::v-deep .v-input__slot {
  background: #101827 !important;
  border-radius: 8px !important;
}

.dark-field ::v-deep fieldset {
  border-color: #344155 !important;
}

.dark-field ::v-deep input,
.dark-field ::v-deep textarea,
.dark-field ::v-deep .v-select__selection {
  color: #e2e8f0 !important;
}

.dark-field ::v-deep .v-label {
  color: #94a3b8 !important;
  font-size: 13px;
}

.section-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.muted {
  color: var(--muted);
  font-size: 12px;
}

/* STATUS */

.status-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 650;
  padding: 5px 9px;
  border-radius: 6px;
  white-space: nowrap;
  background: #263247;
  color: #cbd5e1;
}

.status-ready {
  background: rgba(34, 197, 94, 0.12);
  color: #4ade80;
}

.status-review_required,
.status-pending {
  background: rgba(245, 158, 11, 0.12);
  color: #fbbf24;
}

.status-failed,
.status-cancelled {
  background: rgba(239, 68, 68, 0.12);
  color: #f87171;
}

.status-importing,
.status-validating {
  background: rgba(34, 211, 238, 0.12);
  color: #22d3ee;
}

/* REVIEW PROGRESS */

.progress-panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 11px;
  padding: 17px;
}

.progress-value {
  color: #4ade80;
  font-size: 24px;
  font-weight: 750;
}

/* FILTERS */

.preview-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
}

.filter-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.filter-tab {
  color: #94a3b8;
  border: 1px solid #344155;
  border-radius: 7px;
  padding: 8px 11px;
  font-size: 11px;
  font-weight: 650;
  background: transparent;
  cursor: pointer;
}

.filter-tab:hover {
  border-color: #22d3ee;
}

.filter-active {
  background: rgba(34, 211, 238, 0.1);
  border-color: #0891b2;
  color: #22d3ee;
}

.preview-search {
  max-width: 260px;
  min-width: 190px;
}

/* TABLE */

.preview-table {
  background: var(--surface) !important;
  color: #cbd5e1 !important;
  border: 1px solid var(--border);
  border-radius: 10px;
}

.preview-table ::v-deep th {
  color: #94a3b8 !important;
  font-size: 11px !important;
  font-weight: 700 !important;
  background: #1b2638;
}

.preview-table ::v-deep td {
  border-color: #293548 !important;
  padding-top: 12px !important;
  padding-bottom: 12px !important;
}

.preview-table ::v-deep tbody tr:hover {
  background: #1c283b !important;
}

.table-question {
  font-size: 13px;
  line-height: 1.7;
  max-width: 580px;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}

.answer-group {
  display: flex;
  gap: 5px;
}

.answer-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 27px;
  height: 27px;
  background: rgba(34, 197, 94, 0.12);
  border: 1px solid rgba(34, 197, 94, 0.2);
  border-radius: 6px;
  color: #4ade80;
  font-size: 12px;
  font-weight: 750;
}

.multiple-label {
  color: #fbbf24;
  font-size: 10px;
  display: block;
  margin-top: 4px;
}

.image-tag {
  color: #a78bfa;
  font-size: 12px;
}

.image-tag .v-icon {
  color: #a78bfa;
}

/* EXPANDED QUESTIONS */

.expanded-cell {
  background: #0e1624 !important;
}

.expanded-question {
  padding: 18px 10px;
}

.full-question {
  color: #e2e8f0;
  font-size: 14px;
  line-height: 1.9;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.options-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 9px;
}

.preview-option {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  border: 1px solid #2a3548;
  background: #182233;
  padding: 12px;
  border-radius: 9px;
}

.option-letter {
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #2b374b;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}

.option-content {
  flex: 1;
  min-width: 0;
}

.option-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: 14px;
  line-height: 1.8;
}

.option-correct {
  border-color: rgba(34, 197, 94, 0.35);
  background: rgba(34, 197, 94, 0.06);
}

.option-correct .option-letter {
  background: rgba(34, 197, 94, 0.15);
  color: #4ade80;
}

/* IMAGES */

.image-preview-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 15px;
  background: #0c1422;
  border: 1px solid var(--border);
  border-radius: 10px;
}

.question-image {
  display: block;
  max-width: 100%;
  max-height: 650px;
  object-fit: contain;
  background: #fff;
  border-radius: 5px;
}

.option-image {
  display: block;
  max-width: 100%;
  max-height: 420px;
  object-fit: contain;
  background: #fff;
  border-radius: 5px;
}

.notice-box {
  background: rgba(245, 158, 11, 0.07);
  border: 1px solid rgba(245, 158, 11, 0.2);
  color: #fbbf24;
  padding: 13px;
  border-radius: 8px;
  font-size: 12px;
}

.explanation-box {
  background: rgba(56, 189, 248, 0.05);
  border: 1px solid rgba(56, 189, 248, 0.15);
  padding: 15px;
  border-radius: 9px;
  font-size: 13px;
}

.explanation-box strong {
  color: #38bdf8;
}

/* READINESS */

.checklist-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 0;
  border-bottom: 1px solid var(--border);
  font-size: 13px;
}

.text-green {
  color: #4ade80;
  font-size: 12px;
  font-weight: 650;
}

/* DIALOGS */

.dialog-card {
  background: #151e2e !important;
  color: #e2e8f0 !important;
  border: 1px solid #344155;
  border-radius: 14px !important;
}

.dialog-card .v-card__text {
  color: #cbd5e1 !important;
}

.dialog-card .v-card__title {
  font-size: 19px;
  font-weight: 700;
}

.edit-option {
  background: #101827;
  border: 1px solid #2a3548;
  padding: 12px;
  border-radius: 9px;
}

/* LOADING */

.loading-panel {
  min-height: 350px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: var(--muted);
  font-size: 13px;
}

/* RESPONSIVE */

@media (max-width: 960px) {
  .workflow {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .preview-search {
    max-width: 100%;
  }

  .page-title {
    font-size: 25px;
  }
}

@media (max-width: 600px) {
  .workflow-step {
    padding: 12px;
    gap: 9px;
  }

  .step-sub {
    display: none;
  }

  .paper-banner {
    padding: 16px;
  }

  .paper-banner h2 {
    font-size: 17px;
  }

  .card-head {
    padding: 16px;
  }

  .panel-card > .v-card__text {
    padding: 12px 16px 16px;
  }

  .stat-tile {
    padding: 15px;
  }

  .stat-value {
    font-size: 24px;
  }

  .section-footer {
    align-items: flex-start;
  }
}

/* ========================================
   BACKGROUND IMPORT STATUS
======================================== */

.status-queued {
  color: #fbbf24;
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.24);
}

.status-importing {
  color: #22d3ee;
  background: rgba(6, 182, 212, 0.12);
  border: 1px solid rgba(6, 182, 212, 0.24);
}

.status-completed {
  color: #4ade80;
  background: rgba(34, 197, 94, 0.12);
  border: 1px solid rgba(34, 197, 94, 0.24);
}

.import-status-card {
  border: 1px solid rgba(34, 211, 238, 0.22) !important;
}

.import-success-card {
  border: 1px solid rgba(34, 197, 94, 0.25) !important;
}

.import-percent {
  font-size: 28px;
  font-weight: 800;
  color: #22d3ee;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.import-dialog-header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px !important;
}

.import-dialog-icon,
.import-result-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 54px;
  height: 54px;
  flex-shrink: 0;
  border-radius: 15px;
  background: rgba(6, 182, 212, 0.1);
  border: 1px solid rgba(6, 182, 212, 0.2);
}

.import-paper-title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.6;
  color: #e2e8f0;
}

.import-main-progress {
  padding: 18px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  background: rgba(148, 163, 184, 0.04);
  border-radius: 14px;
}

.import-progress-details {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.import-progress-row {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 13px;
  border: 1px solid rgba(148, 163, 184, 0.12);
  border-radius: 11px;
  background: rgba(148, 163, 184, 0.035);
}

.import-row-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  background: rgba(6, 182, 212, 0.09);
  border-radius: 10px;
}

.import-row-content {
  flex: 1;
  min-width: 0;
  font-size: 13px;
}

.import-row-content strong {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.import-confirm-summary {
  padding: 10px 16px;
  border-radius: 12px;
  background: rgba(148, 163, 184, 0.04);
  border: 1px solid rgba(148, 163, 184, 0.14);
}

.import-result-header {
  display: flex;
  align-items: center;
  gap: 15px;
}

.result-success {
  background: rgba(34, 197, 94, 0.1);
  border-color: rgba(34, 197, 94, 0.2);
}

.import-result-tile {
  padding: 18px 12px;
  border: 1px solid rgba(34, 197, 94, 0.15);
  background: rgba(34, 197, 94, 0.045);
  border-radius: 12px;
  text-align: center;
  height: 100%;
}

.import-result-value {
  font-size: 24px;
  font-weight: 800;
  color: #e2e8f0;
  margin-top: 8px;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 600px) {
  .import-main-progress {
    padding: 13px;
  }

  .import-percent {
    font-size: 23px;
  }

  .import-progress-row {
    gap: 9px;
    padding: 10px;
  }

  .import-row-icon {
    width: 32px;
    height: 32px;
  }

  .import-dialog-header {
    gap: 10px;
    padding: 15px !important;
  }

  .import-result-value {
    font-size: 21px;
  }
}
</style>
