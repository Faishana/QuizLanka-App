<template>
  <div>
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <h1 class="page-title">
          Government exams
        </h1>
        <p class="page-subtitle">
          Register the government exams students can prepare for. Each exam belongs to a category and can have its own subjects and questions.
        </p>
      </div>

      <v-btn class="create-btn" large @click="openCreateDialog">
        <v-icon left size="18">
          mdi-plus
        </v-icon>
        Add exam
      </v-btn>
    </div>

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
        <div class="toolbar-title">
          Registered exams
        </div>

        <div class="toolbar-right">
          <v-select
            v-model="filterCategory"
            :items="categories"
            item-text="name"
            item-value="id"
            placeholder="All categories"
            prepend-inner-icon="mdi-shape-outline"
            outlined
            dense
            clearable
            hide-details
            class="dark-field category-field"
          />

          <v-text-field
            v-model="search"
            placeholder="Search exams"
            prepend-inner-icon="mdi-magnify"
            outlined
            dense
            hide-details
            clearable
            class="dark-field search-field"
          />
        </div>
      </div>

      <!-- ============ TABLE ============ -->
      <v-data-table
        :headers="headers"
        :items="filteredExams"
        :page.sync="tablePage"
        :loading="loading"
        :items-per-page="10"
        item-key="id"
        :footer-props="{
          itemsPerPageOptions: [10, 25, 50],
          itemsPerPageText: 'Exams per page'
        }"
        loading-text="Loading exams…"
        class="dark-table"
      >
        <!-- Exam: image + name + slug + languages -->
        <template v-slot:item.name="{ item }">
          <div class="exam-cell">
            <span class="exam-tile">
              <v-img
                v-if="item.icon"
                :src="item.icon"
                width="40"
                height="40"
                contain
                class="rounded"
              />
              <v-icon v-else size="22" color="var(--ql-accent)">
                mdi-book-open-page-variant
              </v-icon>
            </span>

            <div class="exam-text">
              <div class="cell-name">
                {{ item.name }}
              </div>
              <div v-if="item.slug" class="cell-sub">
                {{ item.slug }}
              </div>

              <div class="lang-group">
                <v-tooltip
                  v-for="loc in languages"
                  :key="loc.code"
                  top
                >
                  <template v-slot:activator="{ on, attrs }">
                    <span
                      class="lang-badge"
                      :class="{ done: hasTranslation(item, loc.code) }"
                      v-bind="attrs"
                      v-on="on"
                    >
                      {{ loc.code.toUpperCase() }}
                    </span>
                  </template>
                  <span>
                    {{ loc.name }}: {{ hasTranslation(item, loc.code) ? 'added' : 'missing' }}
                  </span>
                </v-tooltip>
              </div>
            </div>
          </div>
        </template>

        <template v-slot:item.category="{ item }">
          <span v-if="item.category" class="cat-chip">
            {{ item.category.name }}
          </span>
          <span v-else class="muted">No category</span>
        </template>

        <template v-slot:item.exam_type="{ item }">
          <span v-if="item.exam_type" class="type-chip" :class="typeClass(item.exam_type)">
            {{ item.exam_type }}
          </span>
          <span v-else class="muted">Not set</span>
        </template>

        <!-- Assigned subjects count -->
        <template v-slot:item.subjects_count="{ item }">
          <span class="subject-count-chip">
            <v-icon size="15" class="mr-1">
              mdi-book-open-variant
            </v-icon>

            {{ item.subjects_count || 0 }}
          </span>
        </template>

        <template v-slot:item.is_active="{ item }">
          <span class="status-pill" :class="item.is_active ? 'is-on' : 'is-off'">
            <span class="status-dot" />
            {{ item.is_active ? 'Active' : 'Inactive' }}
          </span>
        </template>

        <template v-slot:item.actions="{ item }">
          <div class="actions-cell">
            <v-tooltip top>
              <template v-slot:activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="icon-btn edit"
                  aria-label="Edit exam"
                  v-bind="attrs"
                  v-on="on"
                  @click="editExam(item)"
                >
                  <v-icon size="18">
                    mdi-pencil-outline
                  </v-icon>
                </v-btn>
              </template>
              <span>Edit</span>
            </v-tooltip>

            <v-tooltip top>
              <template v-slot:activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="icon-btn delete"
                  aria-label="Delete exam"
                  v-bind="attrs"
                  v-on="on"
                  @click="confirmDelete(item)"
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

        <template v-slot:no-data>
          <div class="empty-state">
            <v-icon size="44" color="var(--ql-faint)">
              {{
                search || filterCategory
                  ? 'mdi-magnify-close'
                  : 'mdi-book-open-page-variant-outline'
              }}
            </v-icon>

            <div class="empty-title">
              {{
                search
                  ? 'No matching exams'
                  : filterCategory
                    ? 'No exams in this category'
                    : 'No exams yet'
              }}
            </div>

            <div class="empty-text">
              {{
                search || filterCategory
                  ? 'Try another search term or category.'
                  : 'Register your first government exam to get started.'
              }}
            </div>

            <v-btn
              v-if="search || filterCategory"
              text
              class="cancel-btn mt-4"
              @click="clearFilters"
            >
              <v-icon left size="18">
                mdi-filter-remove-outline
              </v-icon>

              Clear filters
            </v-btn>

            <v-btn
              v-else
              class="create-btn mt-4"
              @click="openCreateDialog"
            >
              <v-icon left size="18">
                mdi-plus
              </v-icon>

              Add exam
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
            {{ isEdit ? 'Edit government exam' : 'Register government exam' }}
            <div class="dialog-sub">
              {{ isEdit ? 'Update the details below and save your changes.' : 'Fill in the details below to add a new exam.' }}
            </div>
          </div>
          <v-spacer />
          <v-btn icon small aria-label="Close" :disabled="saving" @click="closeExamDialog">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="dialog-body">
          <v-form ref="examForm" v-model="valid">
            <!-- 1. Placement -->
            <section class="form-section">
              <h3 class="section-title">
                Category and type
              </h3>
              <p class="section-hint">
                Choose where this exam is listed.
              </p>

              <v-select
                v-model="form.category_id"
                :items="categories"
                item-text="name"
                item-value="id"
                label="Exam category"
                outlined
                dense
                :rules="[rules.required]"
                class="dark-field"
              />

              <v-select
                v-model="form.exam_type"
                :items="examTypes"
                label="Exam type (optional)"
                placeholder="Select exam type"
                outlined
                dense
                clearable
                class="dark-field"
              />
            </section>

            <!-- 2. Names -->
            <section class="form-section">
              <h3 class="section-title">
                Exam name and description
              </h3>
              <p class="section-hint">
                English is required. Add Sinhala and Tamil so every student sees the exam in their language.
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
                  <v-icon v-if="form.translations.si.name" size="14" color="var(--ql-green-text)" class="ml-1">
                    mdi-check-circle
                  </v-icon>
                </v-tab>
                <v-tab class="lang-tab">
                  தமிழ்
                  <v-icon v-if="form.translations.ta.name" size="14" color="var(--ql-green-text)" class="ml-1">
                    mdi-check-circle
                  </v-icon>
                </v-tab>
              </v-tabs>

              <v-tabs-items v-model="languageTab" class="transparent-items">
                <!-- English -->
                <v-tab-item>
                  <v-text-field
                    v-model="form.translations.en.name"
                    label="Exam name (English)"
                    outlined
                    dense
                    :rules="[rules.required]"
                    class="dark-field mt-1"
                  />

                  <v-textarea
                    v-model="form.translations.en.description"
                    label="Description (English)"
                    outlined
                    dense
                    rows="3"
                    auto-grow
                    class="dark-field"
                  />
                </v-tab-item>

                <!-- Sinhala -->
                <v-tab-item>
                  <v-text-field
                    v-model="form.translations.si.name"
                    label="විභාගයේ නම (සිංහල)"
                    outlined
                    dense
                    class="dark-field mt-1"
                  />

                  <v-textarea
                    v-model="form.translations.si.description"
                    label="විස්තරය (සිංහල)"
                    outlined
                    dense
                    rows="3"
                    auto-grow
                    class="dark-field"
                  />
                </v-tab-item>

                <!-- Tamil -->
                <v-tab-item>
                  <v-text-field
                    v-model="form.translations.ta.name"
                    label="தேர்வின் பெயர் (தமிழ்)"
                    outlined
                    dense
                    class="dark-field mt-1"
                  />

                  <v-textarea
                    v-model="form.translations.ta.description"
                    label="விளக்கம் (தமிழ்)"
                    outlined
                    dense
                    rows="3"
                    auto-grow
                    class="dark-field"
                  />
                </v-tab-item>
              </v-tabs-items>
            </section>

            <!-- 3. Image + visibility -->
            <section class="form-section">
              <h3 class="section-title">
                Image and visibility
              </h3>
              <p class="section-hint">
                The image appears next to the exam name in the app.
              </p>

              <div v-if="form.icon_preview || form.existing_icon" class="image-preview">
                <v-img
                  :src="form.icon_preview || form.existing_icon"
                  width="72"
                  height="72"
                  contain
                />
                <span>{{ form.icon_preview ? 'New image' : 'Current image' }}</span>
              </div>

              <v-file-input
                v-model="form.icon_file"
                label="Upload exam image (PNG, JPG or WebP)"
                accept="image/png,image/jpeg,image/webp"
                prepend-icon=""
                prepend-inner-icon="mdi-image-outline"
                outlined
                dense
                show-size
                clearable
                class="dark-field"
                @change="onExamImageSelected"
              />

              <div class="active-row">
                <div>
                  <div class="active-title">
                    Active
                  </div>
                  <div class="muted">
                    Inactive exams are hidden from students.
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
          <v-btn text class="cancel-btn" :disabled="saving" @click="closeExamDialog">
            Cancel
          </v-btn>
          <v-btn
            class="save-btn"
            :loading="saving"
            :disabled="saving"
            @click="saveExam"
          >
            {{ isEdit ? 'Save changes' : 'Create exam' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ DELETE CONFIRM ============ -->
    <v-dialog v-model="deleteDialog" max-width="420" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          Delete this exam?
        </v-card-title>
        <v-card-text class="delete-text">
          <strong>{{ selectedExam ? selectedExam.name : '' }}</strong>
          will be removed. This can’t be undone.
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="deleting" @click="deleteDialog = false">
            Keep exam
          </v-btn>
          <v-btn
            class="danger-btn"
            :loading="deleting"
            :disabled="deleting"
            @click="deleteExam"
          >
            Delete exam
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Snackbar -->
    <v-snackbar v-model="snackbar.show" :color="snackbar.color" timeout="3000">
      {{ snackbar.message }}
      <template v-slot:action="{ attrs }">
        <v-btn text v-bind="attrs" @click="snackbar.show = false">
          Close
        </v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script>
export default {
  name: 'GovernmentExamsPage',

  data () {
    return {
      loading: false,
      saving: false,
      deleting: false,
      dialog: false,
      deleteDialog: false,
      isEdit: false,
      valid: false,
      search: '',

      languageTab: 0,

      languages: [
        { code: 'en', name: 'English' },
        { code: 'si', name: 'Sinhala' },
        { code: 'ta', name: 'Tamil' }
      ],

      categories: [],
      exams: [],
      filterCategory: null,
      selectedExam: null,

      tablePage: 1,

      examStats: {
        total_exams: 0,
        active_exams: 0,
        total_categories: 0
      },

      headers: [
        {
          text: 'Exam',
          value: 'name'
        },
        {
          text: 'Category',
          value: 'category',
          sort: (a, b) =>
            String((a && a.name) || '')
              .localeCompare(
                String((b && b.name) || '')
              )
        },
        {
          text: 'Exam type',
          value: 'exam_type'
        },
        {
          text: 'Subjects',
          value: 'subjects_count',
          align: 'center',
          width: '100px'
        },
        {
          text: 'Status',
          value: 'is_active'
        },
        {
          text: 'Actions',
          value: 'actions',
          sortable: false,
          align: 'end'
        }
      ],

      examTypes: [
        'Open',
        'Limited',
        'Competitive'
      ],

      form: {
        id: null,
        category_id: null,

        translations: {
          en: {
            name: '',
            description: ''
          },
          si: {
            name: '',
            description: ''
          },
          ta: {
            name: '',
            description: ''
          }
        },

        exam_type: '',
        is_active: true,

        icon_file: null,
        existing_icon: null,
        icon_preview: null
      },

      rules: {
        required: value => !!(value && String(value).trim()) || 'This field is required'
      },

      snackbar: {
        show: false,
        message: '',
        color: 'success'
      }
    }
  },

  computed: {
    filteredExams () {
      let items = this.exams

      // Category filter
      if (this.filterCategory) {
        items = items.filter((exam) => {
          const categoryId =
            exam.category_id || exam.category?.id

          return Number(categoryId) ===
            Number(this.filterCategory)
        })
      }

      // Search filter
      const q = String(this.search || '')
        .toLowerCase()
        .trim()

      if (q) {
        items = items.filter((exam) => {
          const translations = (
            exam.translations || []
          ).map(translation => translation.name)

          return [
            exam.name,
            exam.slug,
            exam.exam_type,
            exam.category?.name,
            ...translations
          ].some(value =>
            String(value || '')
              .toLowerCase()
              .includes(q)
          )
        })
      }

      return items
    },

    stats () {
      return [
        {
          label: 'Exams',
          value: this.examStats.total_exams,
          icon: 'mdi-book-open-page-variant-outline',
          cls: 'blue'
        },
        {
          label: 'Active',
          value: this.examStats.active_exams,
          icon: 'mdi-check-circle-outline',
          cls: 'green'
        },
        {
          label: 'Categories',
          value: this.examStats.total_categories,
          icon: 'mdi-shape-outline',
          cls: 'violet'
        }
      ]
    }
  },

  watch: {
    filterCategory () {
      this.tablePage = 1
    },

    search () {
      this.tablePage = 1
    }
  },

  mounted () {
    this.loadCategories()
  },

  beforeDestroy () {
    if (this.form.icon_preview) {
      URL.revokeObjectURL(this.form.icon_preview)
    }
  },

  methods: {
    notify (message, color = 'success') {
      this.snackbar.message = message
      this.snackbar.color = color
      this.snackbar.show = true
    },

    typeClass (type) {
      return `type-${String(type || '').toLowerCase()}`
    },

    clearFilters () {
      this.search = ''
      this.filterCategory = null
      this.tablePage = 1
    },

    hasTranslation (exam, locale) {
      const translation = (exam.translations || []).find(
        item => item.locale === locale
      )

      if (!translation) {
        return false
      }

      return Boolean(
        translation.name && translation.name.trim()
      )
    },

    async loadCategories () {
      try {
        const response = await this.$axios.get(
          '/admin/government-exam-categories'
        )

        const result = response.data.data

        this.categories = Array.isArray(result)
          ? result
          : (result.data || [])

        await this.loadExams()
      } catch (error) {
        console.error('Load categories error:', error)
        this.notify(
          error.response?.data?.message || 'Failed to load categories',
          'error'
        )
      }
    },

    async loadExams () {
      this.loading = true

      try {
        const response = await this.$axios.get(
          '/admin/government-exams',
          {
            params: {
              all: 1
            }
          }
        )

        const result = response.data.data
        const stats = response.data.stats

        // Load all government exams.
        this.exams = Array.isArray(result)
          ? result
          : (result?.data || [])

        // Load actual database statistics.
        this.examStats = {
          total_exams: stats?.total_exams ??
            result?.total ??
            this.exams.length,

          active_exams: stats?.active_exams ??
            this.exams.filter(exam => exam.is_active).length,

          total_categories: stats?.total_categories ??
            this.categories.length
        }
      } catch (error) {
        console.error('Load exams error:', error)
        this.notify(
          error.response?.data?.message || 'Failed to load exams',
          'error'
        )
      } finally {
        this.loading = false
      }
    },

    openCreateDialog () {
      this.isEdit = false
      this.resetForm()
      this.dialog = true
    },

    editExam (exam) {
      this.isEdit = true
      this.languageTab = 0

      const translations = {
        en: {
          name: exam.name || '',
          description: exam.description || ''
        },
        si: {
          name: '',
          description: ''
        },
        ta: {
          name: '',
          description: ''
        }
      }

      ;(exam.translations || []).forEach((translation) => {
        const locale = translation.locale

        if (translations[locale]) {
          translations[locale] = {
            name: translation.name || '',
            description: translation.description || ''
          }
        }
      })

      this.form = {
        id: exam.id,

        category_id: exam.category_id || (
          exam.category ? exam.category.id : null
        ),

        translations,

        exam_type: exam.exam_type || '',
        is_active: Boolean(exam.is_active),

        icon_file: null,
        existing_icon: exam.icon || null,
        icon_preview: null
      }

      this.dialog = true

      this.$nextTick(() => {
        if (this.$refs.examForm) {
          this.$refs.examForm.resetValidation()
        }
      })
    },

    onExamImageSelected (file) {
      if (this.form.icon_preview) {
        URL.revokeObjectURL(this.form.icon_preview)
        this.form.icon_preview = null
      }

      if (!file) {
        this.form.icon_file = null
        return
      }

      this.form.icon_file = file
      this.form.icon_preview = URL.createObjectURL(file)
    },

    closeExamDialog () {
      if (this.form.icon_preview) {
        URL.revokeObjectURL(this.form.icon_preview)
      }

      this.dialog = false
      this.resetForm()
    },

    resetForm () {
      if (this.form.icon_preview) {
        URL.revokeObjectURL(this.form.icon_preview)
      }

      this.languageTab = 0

      this.form = {
        id: null,
        category_id: null,

        translations: {
          en: {
            name: '',
            description: ''
          },
          si: {
            name: '',
            description: ''
          },
          ta: {
            name: '',
            description: ''
          }
        },

        exam_type: '',
        is_active: true,

        icon_file: null,
        existing_icon: null,
        icon_preview: null
      }

      if (this.$refs.examForm) {
        this.$refs.examForm.resetValidation()
      }
    },

    async saveExam () {
      if (!this.$refs.examForm.validate()) {
        // The required English name is on the first tab: show it.
        const enName = this.form.translations.en.name
        if (!enName || !String(enName).trim()) {
          this.languageTab = 0
        }
        return
      }

      this.saving = true

      try {
        const formData = new FormData()

        // Main exam details
        formData.append('category_id', this.form.category_id)

        formData.append(
          'name',
          this.form.translations.en.name.trim()
        )

        formData.append(
          'description',
          this.form.translations.en.description || ''
        )

        formData.append(
          'exam_type',
          this.form.exam_type || ''
        )

        formData.append(
          'is_active',
          this.form.is_active ? '1' : '0'
        )

        // English translation
        formData.append(
          'translations[en][name]',
          this.form.translations.en.name.trim()
        )

        formData.append(
          'translations[en][description]',
          this.form.translations.en.description || ''
        )

        // Sinhala translation
        formData.append(
          'translations[si][name]',
          this.form.translations.si.name.trim()
        )

        formData.append(
          'translations[si][description]',
          this.form.translations.si.description || ''
        )

        // Tamil translation
        formData.append(
          'translations[ta][name]',
          this.form.translations.ta.name.trim()
        )

        formData.append(
          'translations[ta][description]',
          this.form.translations.ta.description || ''
        )

        // Exam image
        if (this.form.icon_file) {
          formData.append('icon', this.form.icon_file)
        }

        if (this.isEdit) {
          formData.append('_method', 'PUT')

          await this.$axios.post(
            `/admin/government-exams/${this.form.id}`,
            formData
          )

          this.notify('Government exam updated successfully')
        } else {
          const response = await this.$axios.post(
            '/admin/government-exams',
            formData
          )

          const createdExam = response.data.data

          // Clear the previous category filter.
          this.filterCategory = null

          // Automatically display the newly created exam.
          this.search = createdExam?.name ||
            this.form.translations.en.name.trim()

          this.tablePage = 1

          this.notify('Government exam created successfully')
        }

        this.closeExamDialog()

        // Refresh exams, subject counts and statistics.
        await this.loadExams()
      } catch (error) {
        console.error('Save exam error:', error)

        const errors = error.response?.data?.errors

        const message = errors
          ? Object.values(errors).flat().join('\n')
          : (
              error.response?.data?.message ||
              'Failed to save exam'
          )

        this.notify(message, 'error')
      } finally {
        this.saving = false
      }
    },

    confirmDelete (exam) {
      this.selectedExam = exam
      this.deleteDialog = true
    },

    async deleteExam () {
      if (!this.selectedExam) { return }

      this.deleting = true

      try {
        await this.$axios.delete(
          `/admin/government-exams/${this.selectedExam.id}`
        )

        this.notify('Government exam deleted successfully')
        this.deleteDialog = false
        this.selectedExam = null

        await this.loadExams()
      } catch (error) {
        console.error('Delete exam error:', error)
        this.notify(
          error.response?.data?.message || 'Failed to delete exam',
          'error'
        )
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
  max-width: 600px;
  margin: 6px 0 0;
}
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
.save-btn {
  background: linear-gradient(90deg, var(--ql-grad-a), var(--ql-grad-b)) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.cancel-btn { color: var(--ql-muted) !important; text-transform: none; letter-spacing: 0; }
.danger-btn {
  background: var(--ql-red) !important;
  color: #fff !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.icon-btn.edit   { color: var(--ql-amber-text) !important; }
.icon-btn.delete { color: var(--ql-red) !important; }
.icon-btn:hover  { background: var(--ql-hover); }
.icon-btn:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }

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
.stat-icon.blue   { background: var(--ql-blue-soft); color: var(--ql-blue-text); }
.stat-icon.green  { background: var(--ql-green-soft); color: var(--ql-green-text); }
.stat-icon.violet { background: var(--ql-violet-soft); color: var(--ql-violet-text); }
.stat-icon .v-icon { color: inherit !important; }
.stat-value {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.1;
}
.stat-label { color: var(--ql-muted); font-size: 12.5px; margin-top: 2px; }

/* ---------- Panel / toolbar ---------- */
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
  padding: 14px 16px;
  border-bottom: 1px solid var(--ql-border);
}
.toolbar-title {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 600;
  font-size: 15px;
}
.toolbar-right { display: flex; gap: 10px; flex: 1 1 460px; justify-content: flex-end; flex-wrap: wrap; }
.category-field { flex: 0 1 240px; min-width: 200px; }
.search-field { flex: 0 1 260px; min-width: 200px; }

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

::v-deep .v-menu__content .v-list { background: var(--ql-surface-solid) !important; }
::v-deep .v-menu__content .v-list-item__title { color: var(--ql-text-2) !important; }
::v-deep .v-menu__content .v-list-item--active { background: var(--ql-accent-soft) !important; }
::v-deep .v-menu__content .v-list-item:hover { background: var(--ql-hover) !important; }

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
  padding-top: 12px !important;
  padding-bottom: 12px !important;
}
.dark-table ::v-deep tbody tr:hover { background: var(--ql-field-bg) !important; }
.dark-table ::v-deep .v-data-footer {
  color: var(--ql-muted) !important;
  border-top: 1px solid var(--ql-border) !important;
}
.dark-table ::v-deep .v-data-footer .v-icon,
.dark-table ::v-deep .v-select__selection { color: var(--ql-muted) !important; }

.exam-cell { display: flex; align-items: center; gap: 14px; min-width: 260px; }
.exam-tile {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 50px;
  height: 50px;
  border-radius: 12px;
  background: var(--ql-hover);
  border: 1px solid var(--ql-border-strong);
}
.cell-name { color: var(--ql-text); font-weight: 600; font-size: 14.5px; line-height: 1.3; }
.cell-sub { color: var(--ql-faint); font-size: 12px; margin-top: 2px; }

.lang-group { display: flex; gap: 4px; margin-top: 6px; }
.lang-badge {
  padding: 1px 7px;
  border-radius: 6px;
  border: 1px dashed var(--ql-border-strong);
  color: var(--ql-faint);
  font-size: 10.5px;
  font-weight: 700;
  cursor: default;
}
.lang-badge.done {
  border: 1px solid var(--ql-green-border);
  background: var(--ql-green-soft);
  color: var(--ql-green-text);
}

.cat-chip {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--ql-accent-soft);
  color: var(--ql-accent);
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
}
.type-chip {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--ql-neutral-soft);
  color: var(--ql-text-2);
  font-size: 12.5px;
  font-weight: 600;
}
.type-open        { background: var(--ql-green-soft); color: var(--ql-green-text); }
.type-limited     { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.type-competitive { background: var(--ql-violet-soft); color: var(--ql-violet-text); }

.subject-count-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 48px;
  padding: 5px 10px;
  border-radius: 8px;
  background: rgba(34, 211, 238, 0.08);
  color: var(--ql-accent);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}

.subject-count-chip .v-icon {
  color: inherit;
}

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

.actions-cell { display: inline-flex; gap: 2px; }

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 44px 16px;
  text-align: center;
}
.empty-title { color: var(--ql-text-2); font-weight: 600; font-size: 16px; margin-top: 10px; }
.empty-text { color: var(--ql-faint); font-size: 13.5px; margin-top: 4px; }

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
.section-title { color: var(--ql-text); font-size: 15px; font-weight: 600; margin: 0; }
.section-hint { color: var(--ql-muted); font-size: 13px; margin: 2px 0 14px; }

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

.image-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
  color: var(--ql-muted);
  font-size: 13px;
}
.image-preview .v-image {
  flex: 0 0 72px;
  border-radius: 10px;
  background: var(--ql-hover);
}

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
</style>
