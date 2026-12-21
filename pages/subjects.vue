<template>
  <div>
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <h1 class="page-title">
          Subjects
        </h1>
        <p class="page-subtitle">
          Create and organise the subjects students study, and choose which grades and A/L streams they belong to.
        </p>
      </div>

      <v-btn class="create-btn" large @click="openCreateDialog">
        <v-icon left size="18">
          mdi-plus
        </v-icon>
        Add subject
      </v-btn>
    </div>

    <!-- Grade filter banner (when opened from a Grade page) -->
    <v-alert
      v-if="gradeFilterId"
      dense
      text
      type="info"
      border="left"
      class="mb-5 filter-alert"
    >
      <div class="d-flex align-center flex-wrap">
        <span>
          Showing only subjects taught in the selected grade.
        </span>
        <v-spacer />
        <v-btn small text color="info" @click="clearGradeFilter">
          Show all subjects
        </v-btn>
      </div>
    </v-alert>

    <!-- ============ SUMMARY ============ -->
    <v-row dense class="mb-4">
      <v-col v-for="stat in stats" :key="stat.label" cols="12" sm="4">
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

    <v-card class="panel-card" flat>
      <!-- ============ TOOLBAR ============ -->
      <div class="toolbar">
        <v-tabs
          v-model="categoryFilter"
          background-color="transparent"
          class="category-tabs"
          show-arrows
          height="44"
        >
          <v-tab
            v-for="(tab, index) in categoryTabs"
            :key="tab.value"
            class="category-tab"
            @click="categoryFilter = index"
          >
            {{ tab.text }}
            <span class="tab-count">{{ tab.count }}</span>
          </v-tab>
        </v-tabs>

        <div class="toolbar-right">
          <v-text-field
            v-model="search"
            placeholder="Search subjects"
            prepend-inner-icon="mdi-magnify"
            outlined
            dense
            hide-details
            clearable
            class="dark-field search-field"
          />

          <v-select
            v-model="statusFilter"
            :items="statusOptions"
            outlined
            dense
            hide-details
            class="dark-field status-field"
          />
        </div>
      </div>

      <!-- ============ TABLE ============ -->
      <v-data-table
        :headers="headers"
        :items="filteredSubjects"
        :loading="loading"
        :footer-props="{ itemsPerPageOptions: [10, 25, 50], itemsPerPageText: 'Subjects per page' }"
        loading-text="Loading subjects…"
        class="dark-table"
      >
        <!-- Subject: icon + name -->
        <template #item.name="{ item }">
          <div class="subject-cell">
            <span
              class="subject-tile"
              :style="{ borderColor: safeColor(item.color), boxShadow: `0 0 0 3px ${safeColor(item.color)}22` }"
            >
              <v-img
                v-if="item.icon"
                :src="item.icon"
                width="36"
                height="36"
                contain
                class="rounded"
              />
              <v-icon v-else size="22" :color="safeColor(item.color)">
                mdi-book-open-page-variant
              </v-icon>
            </span>

            <div class="subject-text">
              <div class="subject-name">
                {{ item.name }}
              </div>
              <div class="subject-id">
                ID {{ item.id }}
              </div>
            </div>
          </div>
        </template>

        <!-- Subject Banner Image -->
        <template #item.banner_image="{ item }">
          <div class="table-banner-cell">
            <v-img
              v-if="item.banner_image"
              :src="item.banner_image"
              width="110"
              height="55"
              contain
              class="table-banner-image"
            />

            <div v-else class="table-banner-empty">
              <v-icon size="18" color="#64748B">
                mdi-image-off-outline
              </v-icon>

              <span>No banner</span>
            </div>
          </div>
        </template>

        <!-- Category -->
        <template #item.grade_category="{ item }">
          <span class="cat-chip" :class="`cat-${item.grade_category}`">
            {{ categoryLabel(item.grade_category) }}
          </span>
        </template>

        <!-- Grades -->
        <template #item.grades="{ item }">
          <v-tooltip v-if="item.grades && item.grades.length" top max-width="320">
            <template #activator="{ on, attrs }">
              <span class="grade-summary" v-bind="attrs" v-on="on">
                <v-icon size="15" class="mr-1">mdi-school-outline</v-icon>
                {{ gradeSummary(item.grades) }}
              </span>
            </template>
            <span>{{ item.grades.map(g => g.name).join(', ') }}</span>
          </v-tooltip>

          <span v-else-if="item.grade_category === 'gov'" class="muted">
            Not grade-specific
          </span>
          <span v-else class="muted">
            No grades assigned
          </span>
        </template>

        <!-- A/L Streams -->
        <template #item.al_streams="{ item }">
          <div v-if="item.al_streams && item.al_streams.length" class="py-2">
            <v-chip
              v-for="stream in item.al_streams"
              :key="stream"
              x-small
              outlined
              color="primary"
              class="mr-1 my-1"
            >
              {{ streamLabel(stream) }}
            </v-chip>
          </div>
          <span v-else class="muted">
            {{ item.grade_category === 'al' ? 'No streams' : 'Not applicable' }}
          </span>
        </template>

        <!-- Status -->
        <template #item.is_active="{ item }">
          <span class="status-pill" :class="item.is_active ? 'is-on' : 'is-off'">
            <span class="status-dot" />
            {{ item.is_active ? 'Active' : 'Inactive' }}
          </span>
        </template>

        <!-- Actions -->
        <template #item.actions="{ item }">
          <div class="actions-cell">
            <!-- Opened from a specific grade: go straight to lessons -->
            <v-btn
              v-if="gradeFilterId"
              small
              depressed
              class="lessons-btn"
              @click="viewLessons(item)"
            >
              <v-icon left x-small>
                mdi-book-open-variant
              </v-icon>
              Lessons
            </v-btn>

            <!-- Otherwise let the admin pick the grade -->
            <v-menu v-else offset-y left>
              <template #activator="{ on, attrs }">
                <v-btn
                  small
                  depressed
                  class="lessons-btn"
                  :disabled="!item.grades || !item.grades.length"
                  v-bind="attrs"
                  v-on="on"
                >
                  <v-icon left x-small>
                    mdi-book-open-variant
                  </v-icon>
                  Lessons
                  <v-icon right x-small>
                    mdi-chevron-down
                  </v-icon>
                </v-btn>
              </template>

              <v-list dense class="menu-list">
                <v-subheader class="menu-subheader">
                  Open lessons for…
                </v-subheader>
                <v-list-item
                  v-for="grade in item.grades"
                  :key="grade.id"
                  @click="viewLessons(item, grade.id)"
                >
                  <v-list-item-title>{{ grade.name }}</v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>

            <v-tooltip top>
              <template #activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="icon-btn edit"
                  v-bind="attrs"
                  aria-label="Edit subject"
                  v-on="on"
                  @click="editSubject(item)"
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
                  v-bind="attrs"
                  aria-label="Delete subject"
                  v-on="on"
                  @click="askDelete(item)"
                >
                  <v-icon size="18">
                    mdi-trash-can-outline
                  </v-icon>
                </v-btn>
              </template>
              <span>Delete</span>
            </v-tooltip>
          </div>
        </template>

        <!-- Empty -->
        <template #no-data>
          <div class="empty-state">
            <v-icon size="44" color="var(--ql-faint)">
              mdi-book-open-page-variant-outline
            </v-icon>
            <div class="empty-title">
              No subjects yet
            </div>
            <div class="empty-text">
              Add your first subject to start building lessons.
            </div>
            <v-btn class="create-btn mt-4" @click="openCreateDialog">
              <v-icon left size="18">
                mdi-plus
              </v-icon>
              Add subject
            </v-btn>
          </div>
        </template>

        <template #no-results>
          <div class="empty-state">
            <v-icon size="40" color="var(--ql-faint)">
              mdi-magnify-close
            </v-icon>
            <div class="empty-title">
              No matching subjects
            </div>
            <div class="empty-text">
              Try a different search or clear the filters.
            </div>
            <v-btn small text class="cancel-btn mt-2" @click="clearFilters">
              Clear filters
            </v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- ============ CREATE / EDIT DIALOG ============ -->
    <v-dialog v-model="dialog" max-width="720" persistent scrollable>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <div>
            {{ isEdit ? 'Edit subject' : 'Add subject' }}
            <div class="dialog-sub">
              {{ isEdit ? 'Update the details below and save your changes.' : 'Fill in the details below to create a new subject.' }}
            </div>
          </div>
        </v-card-title>

        <v-card-text class="dialog-body">
          <v-form ref="subjectForm">
            <!-- 1. Names -->
            <section class="form-section">
              <h3 class="section-title">
                Subject name
              </h3>
              <p class="section-hint">
                Students see the name in their own language, so fill in all three.
              </p>

              <v-text-field
                v-model="form.translations.si.name"
                label="Sinhala"
                placeholder="උදා: විද්‍යාව"
                outlined
                dense
                :rules="[v => !!(v && v.trim()) || 'Sinhala name is required']"
                class="dark-field"
              />

              <v-text-field
                v-model="form.translations.ta.name"
                label="Tamil"
                placeholder="உதாரணம்: அறிவியல்"
                outlined
                dense
                :rules="[v => !!(v && v.trim()) || 'Tamil name is required']"
                class="dark-field"
              />

              <v-text-field
                v-model="form.translations.en.name"
                label="English"
                placeholder="Example: Science"
                outlined
                dense
                :rules="[v => !!(v && v.trim()) || 'English name is required']"
                class="dark-field"
              />
            </section>

            <!-- 2. Placement -->
            <section class="form-section">
              <h3 class="section-title">
                Where it belongs
              </h3>
              <p class="section-hint">
                Pick the exam category first. Grades and streams depend on it.
              </p>

              <v-select
                v-model="form.grade_category"
                :items="categories"
                item-text="text"
                item-value="value"
                label="Category"
                outlined
                dense
                class="dark-field"
                :rules="[v => !!v || 'Select a category']"
                @change="onCategoryChange"
              />

              <v-select
                v-if="form.grade_category && form.grade_category !== 'gov'"
                ref="gradeSelect"
                v-model="form.grade_ids"
                :items="filteredGrades"
                item-text="name"
                item-value="id"
                label="Grades"
                outlined
                dense
                multiple
                chips
                small-chips
                deletable-chips
                :disabled="!form.grade_category"
                :rules="[
                  v => (v && v.length > 0) || 'Select at least one grade'
                ]"
                class="dark-field"
              >
                <template #prepend-item>
                  <v-list-item ripple @click="toggleAllGrades">
                    <v-list-item-action>
                      <v-icon>
                        {{ allGradesSelected ? 'mdi-close-box' : 'mdi-checkbox-blank-outline' }}
                      </v-icon>
                    </v-list-item-action>
                    <v-list-item-content>
                      <v-list-item-title>
                        {{ allGradesSelected ? 'Clear all' : 'Select all' }}
                      </v-list-item-title>
                    </v-list-item-content>
                  </v-list-item>
                  <v-divider class="mt-2" />
                </template>

                <template #append-item>
                  <v-divider class="mb-2" />
                  <div class="pa-2 text-right">
                    <v-btn small text class="cancel-btn" @click="closeGradeMenu">
                      Done
                    </v-btn>
                  </div>
                </template>
              </v-select>

              <v-alert
                v-if="form.grade_category === 'gov'"
                dense
                text
                type="info"
                class="mb-4"
              >
                Government exam subjects don’t need grades or streams.
              </v-alert>

              <v-select
                v-if="form.grade_category === 'al'"
                ref="streamSelect"
                v-model="form.al_streams"
                :items="alStreams"
                item-text="text"
                item-value="value"
                label="A/L streams"
                placeholder="Choose one or more streams"
                outlined
                dense
                multiple
                chips
                deletable-chips
                class="dark-field"
                :rules="[
                  v => (v && v.length > 0) || 'Select at least one A/L stream'
                ]"
              >
                <template #selection="{ item, index }">
                  <v-chip
                    v-if="index < 3"
                    small
                    close
                    @click:close="removeStream(item.value)"
                  >
                    {{ item.text }}
                  </v-chip>

                  <span v-else-if="index === 3" class="grey--text text-caption">
                    +{{ form.al_streams.length - 3 }} more
                  </span>
                </template>

                <template #append-item>
                  <v-divider class="mb-2" />
                  <div class="pa-2 text-right">
                    <v-btn small text class="cancel-btn" @click="closeStreamMenu">
                      Done
                    </v-btn>
                  </div>
                </template>
              </v-select>
            </section>

            <!-- 3. Appearance -->
            <section class="form-section">
              <h3 class="section-title">
                Appearance
              </h3>
              <p class="section-hint">
                The colour and icon help students recognise the subject in the app.
              </p>

              <div class="swatch-row">
                <button
                  v-for="c in colorPresets"
                  :key="c"
                  type="button"
                  class="swatch"
                  :class="{ active: form.color && form.color.toLowerCase() === c.toLowerCase() }"
                  :style="{ background: c }"
                  :aria-label="`Use colour ${c}`"
                  @click="form.color = c"
                />
              </div>

              <v-text-field
                v-model="form.color"
                label="Colour (hex code, e.g. #3B82F6)"
                outlined
                dense
                class="dark-field"
              >
                <template #append>
                  <span class="color-preview" :style="{ background: form.color }" />
                </template>
              </v-text-field>

              <v-file-input
                v-model="form.icon"
                label="Icon (PNG, SVG, JPG or WebP)"
                accept="image/png,image/svg+xml,image/jpeg,image/webp"
                prepend-icon=""
                prepend-inner-icon="mdi-image-outline"
                outlined
                dense
                class="dark-field"
                show-size
              />

              <div v-if="previewImage" class="icon-preview">
                <v-img :src="previewImage" width="56" height="56" contain />
                <span>{{ form.icon ? 'New icon' : 'Current icon' }}</span>
              </div>

              <!-- Subject Banner Image -->
              <div class="banner-upload-section">
                <h4 class="image-field-title">
                  Subject Banner Image
                </h4>

                <p class="section-hint">
                  This image appears on the right side of the subject card
                  in the student mobile app.
                </p>

                <v-file-input
                  v-model="form.banner_image"
                  label="Banner Image (PNG, JPG or WebP)"
                  accept="image/png,image/jpeg,image/webp"
                  prepend-icon=""
                  prepend-inner-icon="mdi-image-multiple-outline"
                  outlined
                  dense
                  clearable
                  show-size
                  class="dark-field"
                  :rules="bannerImageRules"
                  :disabled="saving"
                />

                <div
                  v-if="previewBannerImage"
                  class="banner-image-preview"
                >
                  <v-img
                    :src="previewBannerImage"
                    max-width="320"
                    height="160"
                    contain
                  />

                  <div class="banner-preview-label">
                    <v-icon small color="success" class="mr-1">
                      mdi-check-circle-outline
                    </v-icon>

                    {{ form.banner_image ? 'New banner image' : 'Current banner image' }}
                  </div>
                </div>

                <div v-else class="banner-empty-preview">
                  <v-icon size="36" color="#64748B">
                    mdi-image-outline
                  </v-icon>

                  <span>No banner image selected</span>
                </div>

                <div class="banner-image-hint">
                  Recommended: 800 × 400 px |
                  Transparent PNG | Maximum 4 MB
                </div>
              </div>

              <!-- Live Subject Card Preview -->
              <div class="mobile-preview-section">
                <h4 class="image-field-title">
                  Mobile App Preview
                </h4>

                <p class="section-hint">
                  Approximate subject card appearance in the student app.
                </p>

                <div
                  class="mobile-subject-card"
                  :style="{
                    borderColor: safeColor(form.color)
                  }"
                >
                  <!-- Left Icon -->
                  <div
                    class="mobile-subject-icon"
                    :style="{ backgroundColor: safeColor(form.color) }"
                  >
                    <v-img
                      v-if="previewImage"
                      :src="previewImage"
                      width="32"
                      height="32"
                      contain
                    />

                    <v-icon v-else color="white" size="25">
                      mdi-book-open-page-variant
                    </v-icon>
                  </div>

                  <!-- Subject Name -->
                  <div class="mobile-subject-info">
                    <div class="mobile-subject-name">
                      {{
                        form.translations.si.name ||
                          form.translations.en.name ||
                          'Subject Name'
                      }}
                    </div>

                    <div class="mobile-subject-subtitle">
                      {{ form.translations.en.name || 'Subject' }}
                    </div>
                  </div>

                  <!-- Banner Image -->
                  <div
                    v-if="previewBannerImage"
                    class="mobile-subject-banner"
                  >
                    <v-img
                      :src="previewBannerImage"
                      width="115"
                      height="80"
                      contain
                    />
                  </div>

                  <!-- Arrow -->
                  <v-icon color="#475569" size="22">
                    mdi-chevron-right
                  </v-icon>
                </div>
              </div>

              <v-textarea
                v-model="form.description"
                label="Description (optional)"
                outlined
                dense
                rows="2"
                class="dark-field"
              />
            </section>
          </v-form>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />

          <v-btn text class="cancel-btn" :disabled="saving" @click="closeDialog">
            Cancel
          </v-btn>

          <v-btn
            class="save-btn"
            :loading="saving"
            :disabled="saving"
            @click="saveSubject"
          >
            {{ isEdit ? 'Save changes' : 'Create subject' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ DELETE CONFIRM ============ -->
    <v-dialog v-model="deleteDialog" max-width="500" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <v-icon color="error" left>
            mdi-alert-circle-outline
          </v-icon>
          Delete Subject Permanently?
        </v-card-title>

        <v-card-text class="delete-text">
          <div v-if="deleteTarget">
            <p>
              Are you sure you want to permanently delete
              <strong>{{ deleteTarget.name }}</strong>?
            </p>

            <v-alert
              type="warning"
              dense
              text
              class="my-4"
            >
              This subject has
              <strong>{{ deleteQuestionsCount }} questions</strong>
              assigned to it.
            </v-alert>

            <p class="mb-2">
              If you continue, the following data will be permanently deleted:
            </p>

            <ul class="mb-4">
              <li>{{ deleteQuestionsCount }} questions</li>
              <li>All associated answer options</li>
              <li>Correct answers and explanations</li>
              <li>Quiz and quiz-level question assignments</li>
              <li>Student answers related to these questions</li>
            </ul>

            <p class="error--text font-weight-bold">
              This action cannot be undone.
            </p>
          </div>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />

          <v-btn
            text
            class="cancel-btn"
            :disabled="deleting"
            @click="closeDeleteDialog"
          >
            Cancel
          </v-btn>

          <v-btn
            class="danger-btn"
            :loading="deleting"
            :disabled="deleting || deleteCountLoading"
            @click="confirmDelete"
          >
            Yes, Delete Everything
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
      deleteQuestionsCount: 0,
      deleteCountLoading: false,
      isEdit: false,

      subjects: [],
      grades: [],
      previewImage: null,

      // Banner image states
      previewBannerImage: null,
      existingBannerImage: null,
      bannerObjectUrl: null,

      // Banner image validation
      bannerImageRules: [
        v => !v ||
          ['image/png', 'image/jpeg', 'image/webp'].includes(v.type) ||
          'Only PNG, JPG and WebP images are allowed',

        v => !v ||
          v.size <= 4 * 1024 * 1024 ||
          'Banner image must be less than or equal to 4 MB'
      ],

      // list controls (UI only)
      search: '',
      categoryFilter: 0,
      statusFilter: 'all',
      statusOptions: [
        { text: 'All statuses', value: 'all' },
        { text: 'Active', value: 'active' },
        { text: 'Inactive', value: 'inactive' }
      ],

      colorPresets: [
        '#3B82F6', '#22D3EE', '#10B981', '#84CC16',
        '#F59E0B', '#F97316', '#EF4444', '#EC4899',
        '#A855F7', '#6366F1'
      ],

      categories: [
        { text: 'Grade 5 Scholarship', value: 'scholarship' },
        { text: 'Ordinary Level (O/L)', value: 'ol' },
        { text: 'Advanced Level (A/L)', value: 'al' },
        { text: 'Government Exams', value: 'gov' }
      ],

      alStreams: [
        { text: 'Biological Science', value: 'bio' },
        { text: 'Physical Science / Maths', value: 'maths' },
        { text: 'Technology', value: 'technology' },
        { text: 'Arts', value: 'arts' },
        { text: 'Commerce', value: 'commerce' }
      ],

      form: {
        id: null,

        translations: {
          si: { name: '' },
          ta: { name: '' },
          en: { name: '' }
        },

        grade_category: null,
        grade_ids: [],
        al_streams: [],
        color: '#3B82F6',
        description: '',
        icon: null,
        banner_image: null,
        sort_order: 0,
        is_active: 1
      },

      headers: [
        { text: 'Subject', value: 'name' },

        {
          text: 'Banner',
          value: 'banner_image',
          sortable: false,
          width: 150
        },

        { text: 'Category', value: 'grade_category' },
        { text: 'Grades', value: 'grades', sortable: false },
        { text: 'A/L streams', value: 'al_streams', sortable: false },
        { text: 'Status', value: 'is_active' },

        {
          text: 'Actions',
          value: 'actions',
          sortable: false,
          align: 'end'
        }
      ]
    }
  },

  computed: {
    gradeFilterId () {
      return this.$route.query.grade || null
    },

    filteredGrades () {
      if (!this.form.grade_category) {
        return []
      }

      const categoryMap = {
        scholarship: 'primary',
        ol: 'ol',
        al: 'al'
      }

      const selectedCategory = categoryMap[this.form.grade_category]

      if (!selectedCategory) {
        return []
      }

      return this.grades.filter((grade) => {
        const gradeCategory = String(
          grade.category || grade.grade_category || ''
        ).toLowerCase()

        return gradeCategory === selectedCategory
      })
    },

    allGradesSelected () {
      return (
        this.filteredGrades.length > 0 &&
        this.form.grade_ids.length === this.filteredGrades.length
      )
    },

    stats () {
      const total = this.subjects.length
      const active = this.subjects.filter(s => s.is_active).length
      return [
        { label: 'Total subjects', value: total, icon: 'mdi-book-multiple-outline', cls: 'blue' },
        { label: 'Active', value: active, icon: 'mdi-check-circle-outline', cls: 'green' },
        { label: 'Inactive', value: total - active, icon: 'mdi-pause-circle-outline', cls: 'red' }
      ]
    },

    categoryTabs () {
      const count = value =>
        this.subjects.filter(s => s.grade_category === value).length

      return [
        { text: 'All', value: 'all', count: this.subjects.length },
        ...this.categories.map(c => ({
          text: c.text,
          value: c.value,
          count: count(c.value)
        }))
      ]
    },

    activeCategory () {
      const tab = this.categoryTabs[this.categoryFilter]
      return tab ? tab.value : 'all'
    },

    filteredSubjects () {
      return this.subjects.filter((s) => {
        // 1. Category Filter
        if (this.activeCategory !== 'all' && s.grade_category !== this.activeCategory) {
          return false
        }

        // 2. Status Filter
        if (this.statusFilter === 'active' && !s.is_active) {
          return false
        }
        if (this.statusFilter === 'inactive' && s.is_active) {
          return false
        }

        // 3. Search Filter
        const q = String(this.search || '').toLowerCase().trim()
        if (q) {
          const t = s.translations || {}
          const haystack = [
            s.name,
            s.description,
            this.categoryLabel(s.grade_category),
            t.si && t.si.name,
            t.ta && t.ta.name,
            t.en && t.en.name,
            ...(s.grades || []).map(g => g.name),
            ...(s.al_streams || []).map(stream => this.streamLabel(stream))
          ]
          const matchesSearch = haystack.some(h => String(h || '').toLowerCase().includes(q))
          if (!matchesSearch) { return false }
        }

        return true
      })
    }
  },

  watch: {
    'form.icon' (file) {
      if (file instanceof File) {
        this.previewImage = URL.createObjectURL(file)
      } else if (!file) {
        this.previewImage = null
      }
    },

    'form.banner_image' (file) {
      // Release previous local preview URL
      this.releaseBannerObjectUrl()

      if (file instanceof File) {
        this.bannerObjectUrl = URL.createObjectURL(file)
        this.previewBannerImage = this.bannerObjectUrl
      } else {
        // Restore existing banner when file selection is cleared
        this.previewBannerImage = this.existingBannerImage
      }
    },

    '$route.query.grade' () {
      this.loadSubjects()
    }
  },

  mounted () {
    this.loadSubjects()
    this.loadGrades()
  },

  beforeDestroy () {
    this.releaseBannerObjectUrl()
  },

  methods: {
    releaseBannerObjectUrl () {
      if (this.bannerObjectUrl) {
        URL.revokeObjectURL(this.bannerObjectUrl)
        this.bannerObjectUrl = null
      }
    },

    notify (type, message) {
      try {
        if (this.$toast && typeof this.$toast[type] === 'function') {
          this.$toast[type](message)
          return
        }
      } catch (e) {
        // ignore
      }
      if (type === 'error') {
        console.error('[Notification Error]', message)
      } else {
        console.log('[Notification Success]', message)
      }
    },

    categoryLabel (value) {
      const category = this.categories.find(item => item.value === value)
      return category ? category.text : (value || '-')
    },

    streamLabel (value) {
      const stream = this.alStreams.find(item => item.value === value)
      return stream ? stream.text : (value || '-')
    },

    safeColor (value) {
      if (!value || typeof CSS === 'undefined' || !CSS.supports) {
        return value || '#3B82F6'
      }
      return CSS.supports('color', value) ? value : '#3B82F6'
    },

    gradeSummary (grades) {
      const nums = []
      const others = []

      grades.forEach((g) => {
        const m = /^Grade\s+(\d+)$/i.exec(String(g.name).trim())
        if (m) {
          nums.push(parseInt(m[1], 10))
        } else {
          others.push(g.name)
        }
      })

      nums.sort((a, b) => a - b)

      const parts = []
      let i = 0
      while (i < nums.length) {
        let j = i
        while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) {
          j++
        }
        parts.push(j - i >= 2 ? `${nums[i]}–${nums[j]}` : nums.slice(i, j + 1).join(', '))
        i = j + 1
      }

      const text = parts.join(', ')
      const label = nums.length === 1 && !others.length ? 'Grade' : 'Grades'

      return nums.length
        ? `${label} ${text}${others.length ? ', ' + others.join(', ') : ''}`
        : others.join(', ')
    },

    clearFilters () {
      this.search = ''
      this.categoryFilter = 0
      this.statusFilter = 'all'
    },

    clearGradeFilter () {
      this.$router.push({ path: this.$route.path })
    },

    removeStream (value) {
      this.form.al_streams = this.form.al_streams.filter(
        stream => stream !== value
      )
    },

    guessCategory (grades) {
      if (!Array.isArray(grades) || !grades.length) {
        return null
      }
      return grades[0].category || null
    },

    async loadSubjects () {
      try {
        this.loading = true

        const gradeId = this.$route.query.grade
        let response

        if (gradeId) {
          response = await this.$axios.get(
            `/admin/subjects/grade/${gradeId}`,
            {
              params: { locale: 'en' }
            }
          )
        } else {
          response = await this.$axios.get(
            '/admin/subjects',
            {
              params: { locale: 'en' }
            }
          )
        }

        this.subjects = response.data.data || []
      } catch (error) {
        console.error('Failed to load subjects:', {
          status: error.response && error.response.status,
          data: error.response && error.response.data,
          message: error.message
        })

        const msg =
          (error.response && error.response.data && error.response.data.message) ||
          'Failed to load subjects'

        this.notify('error', msg)
      } finally {
        this.loading = false
      }
    },

    async loadGrades () {
      try {
        const response = await this.$axios.get('/admin/grades')
        this.grades = response.data.data || []
      } catch (error) {
        console.error('Failed to load grades:', {
          status: error.response && error.response.status,
          data: error.response && error.response.data,
          message: error.message
        })

        const msg =
          (error.response && error.response.data && error.response.data.message) ||
          'Failed to load grades'

        this.notify('error', msg)
      }
    },

    viewLessons (subject, pickedGradeId) {
      const gradeId = pickedGradeId || this.$route.query.grade

      if (!gradeId) {
        this.notify(
          'error',
          'Please open Subjects from a specific Grade first.'
        )
        return
      }

      this.$router.push({
        path: '/lessons',
        query: {
          grade_id: gradeId,
          subject_id: subject.id
        }
      })
    },

    closeGradeMenu () {
      this.$nextTick(() => {
        const el = this.$refs.gradeSelect
        if (!el) { return }
        if (typeof el.blur === 'function') { el.blur() }
        const input = el.$el && el.$el.querySelector('input')
        if (input) {
          input.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: 'Escape',
              code: 'Escape',
              keyCode: 27,
              which: 27,
              bubbles: true
            })
          )
        }
      })
    },

    closeStreamMenu () {
      this.$nextTick(() => {
        const el = this.$refs.streamSelect
        if (!el) { return }
        if (typeof el.blur === 'function') { el.blur() }
        const input = el.$el && el.$el.querySelector('input')
        if (input) {
          input.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: 'Escape',
              code: 'Escape',
              keyCode: 27,
              which: 27,
              bubbles: true
            })
          )
        }
      })
    },

    toggleAllGrades () {
      if (this.allGradesSelected) {
        this.form.grade_ids = []
      } else {
        this.form.grade_ids = this.filteredGrades.map(g => g.id)
      }
    },

    onCategoryChange () {
      if (this.form.grade_category === 'gov') {
        this.form.grade_ids = []
        this.form.al_streams = []
        return
      }

      const categoryMap = {
        scholarship: 'primary',
        ol: 'ol',
        al: 'al'
      }

      const selectedCategory = categoryMap[this.form.grade_category]

      const allowedIds = this.grades
        .filter((grade) => {
          const gradeCategory = String(
            grade.category || grade.grade_category || ''
          ).toLowerCase()
          return gradeCategory === selectedCategory
        })
        .map(grade => grade.id)

      this.form.grade_ids = this.form.grade_ids.filter(
        id => allowedIds.includes(id)
      )

      if (this.form.grade_category !== 'al') {
        this.form.al_streams = []
      }
    },

    resetForm () {
      this.releaseBannerObjectUrl()

      this.previewImage = null
      this.previewBannerImage = null
      this.existingBannerImage = null

      this.form = {
        id: null,

        translations: {
          si: { name: '' },
          ta: { name: '' },
          en: { name: '' }
        },

        grade_category: null,
        grade_ids: [],
        al_streams: [],
        color: '#3B82F6',
        description: '',

        icon: null,
        banner_image: null,

        sort_order: 0,
        is_active: 1
      }

      if (this.$refs.subjectForm) {
        this.$refs.subjectForm.resetValidation()
      }
    },

    openCreateDialog () {
      this.isEdit = false
      this.resetForm()
      this.dialog = true
    },

    editSubject (subject) {
      this.isEdit = true

      // Clear previous local banner preview
      this.releaseBannerObjectUrl()

      // Existing image URLs
      this.previewImage = subject.icon || null

      this.existingBannerImage = subject.banner_image || null
      this.previewBannerImage = this.existingBannerImage

      const gradeIds =
        Array.isArray(subject.grade_ids) && subject.grade_ids.length
          ? [...subject.grade_ids]
          : (subject.grades || []).map(g => g.id)

      let streams = Array.isArray(subject.al_streams)
        ? [...subject.al_streams]
        : []

      if (!streams.length && Array.isArray(subject.grades)) {
        streams = [
          ...new Set(
            subject.grades.reduce((all, grade) => {
              return all.concat(grade.al_streams || [])
            }, [])
          )
        ]
      }

      if (!streams.length && subject.al_stream) {
        streams = [subject.al_stream]
      }

      const category =
        subject.grade_category ||
        this.guessCategory(subject.grades)

      const translations = subject.translations || {}

      this.form = {
        id: subject.id,

        translations: {
          si: {
            name: translations.si && translations.si.name
              ? translations.si.name
              : ''
          },

          ta: {
            name: translations.ta && translations.ta.name
              ? translations.ta.name
              : ''
          },

          en: {
            name: translations.en && translations.en.name
              ? translations.en.name
              : (subject.name || '')
          }
        },

        grade_category: category,
        grade_ids: gradeIds,
        al_streams: streams,

        color: subject.color || '#3B82F6',
        description: subject.description || '',

        icon: null,
        banner_image: null,

        sort_order: subject.sort_order ?? 0,
        is_active: subject.is_active ?? 1
      }

      this.dialog = true
    },

    closeDialog () {
      this.dialog = false
      this.previewImage = null
      this.resetForm()
    },

    async saveSubject () {
      if (!this.$refs.subjectForm.validate()) {
        return
      }

      const category = this.form.grade_category

      if (category !== 'gov' && (!Array.isArray(this.form.grade_ids) || this.form.grade_ids.length === 0)) {
        this.notify('error', 'Please select at least one grade')
        return
      }

      if (category === 'al' && (!Array.isArray(this.form.al_streams) || this.form.al_streams.length === 0)) {
        this.notify('error', 'Please select at least one A/L stream')
        return
      }

      try {
        this.saving = true
        const formData = new FormData()

        formData.append('translations[si][name]', this.form.translations.si.name.trim())
        formData.append('translations[ta][name]', this.form.translations.ta.name.trim())
        formData.append('translations[en][name]', this.form.translations.en.name.trim())
        formData.append('grade_category', category)
        formData.append('color', this.form.color || '#3B82F6')
        formData.append('description', this.form.description || '')

        this.form.grade_ids.forEach((id) => {
          formData.append('grade_ids[]', id)
        })

        if (category === 'al') {
          this.form.al_streams.forEach((stream) => {
            formData.append('al_streams[]', stream)
          })
        }

        // Upload new subject icon
        if (this.form.icon instanceof File) {
          formData.append('icon', this.form.icon)
        }

        // Upload new subject banner image
        if (this.form.banner_image instanceof File) {
          formData.append(
            'banner_image',
            this.form.banner_image
          )
        }

        // Preserve subject sort order
        formData.append(
          'sort_order',
          String(this.form.sort_order ?? 0)
        )

        // Preserve current active status when editing
        if (this.isEdit) {
          formData.append(
            'is_active',
            this.form.is_active ? '1' : '0'
          )
        }

        let response

        if (this.isEdit) {
          formData.append('_method', 'PUT')
          response = await this.$axios.post(`/admin/subjects/${this.form.id}`, formData)
        } else {
          response = await this.$axios.post('/admin/subjects', formData)
        }

        this.notify(
          'success',
          (response && response.data && response.data.message) ||
            (this.isEdit ? 'Subject updated successfully' : 'Subject created successfully')
        )

        this.dialog = false
        this.resetForm()

        await this.$nextTick()
        await this.loadSubjects()
        this.subjects = [...this.subjects]
      } catch (error) {
        console.error('Failed to save subject:', {
          status: error.response && error.response.status,
          data: error.response && error.response.data,
          message: error.message
        })

        let message = 'Failed to save subject'
        const data = error.response && error.response.data

        if (data) {
          if (data.message) {
            message = data.message
          }
          if (data.errors && typeof data.errors === 'object') {
            const firstField = Object.keys(data.errors)[0]
            if (firstField && Array.isArray(data.errors[firstField]) && data.errors[firstField].length) {
              message = `${firstField}: ${data.errors[firstField][0]}`
            }
          }
        }

        this.notify('error', message)
      } finally {
        this.saving = false
      }
    },

    askDelete (subject) {
      this.deleteTarget = subject
      this.deleteQuestionsCount = 0
      this.deleteDialog = true

      this.loadDeleteQuestionCount(subject.id)
    },

    async loadDeleteQuestionCount (subjectId) {
      try {
        this.deleteCountLoading = true

        const response = await this.$axios.get(
          `/admin/subjects/${subjectId}/delete-info`
        )

        this.deleteQuestionsCount =
          response.data.questions_count || 0
      } catch (error) {
        console.error('Failed to load subject delete information:', error)

        this.notify(
          'error',
          'Failed to load subject question count. Please try again.'
        )

        this.closeDeleteDialog()
      } finally {
        this.deleteCountLoading = false
      }
    },

    closeDeleteDialog () {
      if (this.deleting) {
        return
      }

      this.deleteDialog = false
      this.deleteTarget = null
      this.deleteQuestionsCount = 0
    },

    async confirmDelete () {
      const subject = this.deleteTarget

      if (!subject || this.deleteCountLoading) {
        return
      }

      try {
        this.deleting = true

        const response = await this.$axios.delete(
          `/admin/subjects/${subject.id}`
        )

        this.notify(
          'success',
          response.data.message ||
            'Subject and associated questions deleted successfully.'
        )

        this.deleteDialog = false
        this.deleteTarget = null
        this.deleteQuestionsCount = 0

        await this.loadSubjects()
        this.subjects = [...this.subjects]
      } catch (error) {
        console.error('Failed to delete subject:', {
          status: error.response && error.response.status,
          data: error.response && error.response.data,
          message: error.message
        })

        const msg =
          (error.response &&
            error.response.data &&
            error.response.data.message) ||
          'Failed to delete subject'

        this.notify('error', msg)
      } finally {
        this.deleting = false
      }
    }
  }
}
</script>

<style scoped>
/* =========================================
   SUBJECT BANNER IMAGE
========================================= */

.banner-upload-section {
  margin-top: 22px;
  margin-bottom: 22px;
  padding: 16px;
  border: 1px solid #334155;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.35);
}

.image-field-title {
  font-size: 14px;
  font-weight: 600;
  color: #e2e8f0;
  margin-bottom: 6px;
}

.banner-image-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 14px;
  min-height: 180px;
  background: #f1f5f9;
  border: 1px solid #334155;
  border-radius: 10px;
}

.banner-preview-label {
  display: flex;
  align-items: center;
  margin-top: 12px;
  font-size: 12px;
  font-weight: 500;
  color: #475569;
}

.banner-empty-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 140px;
  gap: 8px;
  border: 1px dashed #475569;
  border-radius: 10px;
  color: #94a3b8;
  font-size: 13px;
}

.banner-image-hint {
  margin-top: 10px;
  font-size: 11px;
  line-height: 1.6;
  color: #94a3b8;
}

/* =========================================
   TABLE BANNER
========================================= */

.table-banner-cell {
  padding: 8px 0;
}

.table-banner-image {
  background: #f1f5f9;
  border-radius: 8px;
  border: 1px solid #334155;
}

.table-banner-empty {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: #64748b;
  white-space: nowrap;
}

/* =========================================
   MOBILE SUBJECT CARD PREVIEW
========================================= */

.mobile-preview-section {
  margin: 20px 0;
}

.mobile-subject-card {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 100px;
  padding: 12px;
  border: 1px solid #3b82f6;
  border-radius: 16px;
  background: #f8fafc;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

.mobile-subject-icon {
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
}

.mobile-subject-info {
  flex: 1;
  min-width: 0;
}

.mobile-subject-name {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  overflow-wrap: anywhere;
}

.mobile-subject-subtitle {
  font-size: 11px;
  color: #64748b;
  margin-top: 4px;
}

.mobile-subject-banner {
  width: 115px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

@media (max-width: 480px) {
  .mobile-subject-card {
    gap: 8px;
    padding: 10px;
  }

  .mobile-subject-banner {
    width: 75px;
  }

  .mobile-subject-name {
    font-size: 13px;
  }

  .mobile-subject-icon {
    width: 38px;
    height: 38px;
  }
}
</style>

<style scoped>
/* ---------- Header ---------- */
.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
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
  max-width: 560px;
  margin: 6px 0 0;
}

.create-btn {
  background: linear-gradient(90deg, var(--ql-grad-a), var(--ql-grad-b)) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  box-shadow: none !important;
}

.filter-alert {
  background: var(--ql-blue-soft) !important;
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
.stat-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
}
.stat-icon.blue  { background: var(--ql-blue-soft); color: var(--ql-blue-text); }
.stat-icon.green { background: var(--ql-green-soft); color: var(--ql-green-text); }
.stat-icon.red   { background: var(--ql-red-soft); color: var(--ql-red); }
.stat-icon .v-icon { color: inherit !important; }
.stat-value {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.1;
}
.stat-label {
  color: var(--ql-muted);
  font-size: 12.5px;
  margin-top: 2px;
}

/* ---------- Panel + toolbar ---------- */
.panel-card {
  box-shadow: var(--ql-shadow) !important;
  background: var(--ql-surface) !important;
  border: 1px solid var(--ql-border);
  border-radius: 14px;
  overflow: hidden;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 8px 16px 8px 8px;
  border-bottom: 1px solid var(--ql-border);
}
.category-tabs {
  flex: 1 1 420px;
  min-width: 0;
}
.category-tabs ::v-deep .v-tabs-bar,
.category-tabs ::v-deep .v-tabs-bar__content {
  background: transparent !important;
}
.category-tab {
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
  font-size: 13.5px;
  color: var(--ql-muted) !important;
}
.category-tab.v-tab--active { color: var(--ql-accent) !important; }
.tab-count {
  margin-left: 8px;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--ql-neutral-soft);
  color: var(--ql-text-2);
  font-size: 11.5px;
}
.category-tab.v-tab--active .tab-count {
  background: var(--ql-accent-soft);
  color: var(--ql-accent);
}
.toolbar-right {
  display: flex;
  gap: 10px;
  flex: 0 1 460px;
  min-width: 260px;
}
.search-field { flex: 1 1 auto; }
.status-field { flex: 0 0 150px; }

/* ---------- Form fields ---------- */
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

/* Dropdown menus (rendered in body) */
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
.menu-subheader { color: var(--ql-faint) !important; }

/* ---------- Table ---------- */
.dark-table { background: transparent !important; }
.dark-table ::v-deep table { background: transparent; }
.dark-table ::v-deep th {
  background: var(--ql-subtle) !important;
  color: var(--ql-muted) !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  height: 46px !important;
  border-bottom: 1px solid var(--ql-border) !important;
}
.dark-table ::v-deep td {
  color: var(--ql-text-2) !important;
  border-bottom: 1px solid var(--ql-row-line) !important;
  font-size: 14px;
  padding-top: 10px !important;
  padding-bottom: 10px !important;
}
.dark-table ::v-deep tbody tr:hover {
  background: var(--ql-field-bg) !important;
}
.dark-table ::v-deep .v-data-footer {
  color: var(--ql-muted) !important;
  border-top: 1px solid var(--ql-border) !important;
}
.dark-table ::v-deep .v-data-footer .v-icon,
.dark-table ::v-deep .v-select__selection {
  color: var(--ql-muted) !important;
}

/* Subject cell */
.subject-cell {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 220px;
}
.subject-tile {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 12px;
  background: var(--ql-hover);
  border: 2px solid #3B82F6;
}
.subject-name {
  color: var(--ql-text);
  font-weight: 600;
  font-size: 14.5px;
  line-height: 1.3;
}
.subject-id {
  color: var(--ql-faint);
  font-size: 12px;
  margin-top: 2px;
}

/* Category chips: one hue per category */
.cat-chip {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
  background: var(--ql-neutral-soft);
  color: var(--ql-text-2);
}
.cat-scholarship { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.cat-ol          { background: var(--ql-accent-soft); color: var(--ql-accent); }
.cat-al          { background: var(--ql-violet-soft); color: var(--ql-violet-text); }
.cat-gov         { background: var(--ql-green-soft); color: var(--ql-green-text); }

.grade-summary {
  display: inline-flex;
  align-items: center;
  color: var(--ql-text-2);
  font-size: 13.5px;
  cursor: default;
  white-space: nowrap;
}
.grade-summary .v-icon { color: var(--ql-faint) !important; }
.muted { color: var(--ql-faint); font-size: 13px; }

/* Status */
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
}
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.status-pill.is-on  { background: var(--ql-green-soft); color: var(--ql-green-text); }
.status-pill.is-off { background: var(--ql-red-soft); color: var(--ql-red); }

/* Actions */
.actions-cell {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  white-space: nowrap;
}
.lessons-btn {
  background: var(--ql-blue-soft) !important;
  color: var(--ql-blue-text) !important;
  font-weight: 600;
  letter-spacing: 0;
  text-transform: none;
}
.icon-btn.edit   { color: var(--ql-amber-text) !important; }
.icon-btn.delete { color: var(--ql-red) !important; }
.icon-btn:hover  { background: var(--ql-hover); }
.icon-btn:focus-visible,
.lessons-btn:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }

/* Empty */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 44px 16px;
  text-align: center;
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
.dialog-body { padding: 8px 24px 8px !important; max-height: 68vh; }
.dialog-actions {
  border-top: 1px solid var(--ql-row-line);
  padding: 12px 24px !important;
}

.form-section {
  padding: 16px 0 4px;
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

.swatch-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.swatch {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: 2px solid transparent;
  cursor: pointer;
}
.swatch.active { border-color: var(--ql-text); }
.swatch:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }
.color-preview {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  display: inline-block;
  border: 1px solid var(--ql-border-strong);
}

.icon-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: -4px 0 16px;
  color: var(--ql-muted);
  font-size: 13px;
}
.icon-preview .v-image {
  flex: 0 0 56px;
  border-radius: 10px;
  background: var(--ql-hover);
}

.delete-text { color: var(--ql-text-2) !important; font-size: 14.5px; }
.delete-text strong { color: var(--ql-text); }

.cancel-btn {
  color: var(--ql-muted) !important;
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

@media (max-width: 600px) {
  .toolbar-right { flex-basis: 100%; }
  .status-field { flex-basis: 130px; }
}
</style>
