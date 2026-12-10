<template>
  <v-container fluid>
    <!-- Header -->
    <v-row align="center" class="mb-4">
      <v-col cols="12" md="7">
        <h2 class="text-h5 font-weight-bold">
          Government Exams
        </h2>
        <p class="grey--text mb-0">
          Register and manage government examinations.
        </p>
      </v-col>

      <v-col cols="12" md="5" class="text-md-right">
        <v-btn color="primary" @click="openCreateDialog">
          <v-icon left>
            mdi-plus
          </v-icon>
          Add Exam
        </v-btn>
      </v-col>
    </v-row>

    <!-- Filter -->
    <v-card outlined class="mb-4">
      <v-card-text>
        <v-row align="center">
          <v-col cols="12" md="5">
            <v-select
              v-model="filterCategory"
              :items="categories"
              item-text="name"
              item-value="id"
              label="Filter by Category"
              outlined
              dense
              clearable
              hide-details
              @change="loadExams"
            />
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Exams Table -->
    <v-card outlined>
      <v-card-title>
        Registered Exams
        <v-spacer />
        <v-text-field
          v-model="search"
          append-icon="mdi-magnify"
          label="Search exams"
          single-line
          hide-details
          dense
          outlined
          style="max-width: 280px"
        />
      </v-card-title>

      <v-data-table
        :headers="headers"
        :items="exams"
        :search="search"
        :loading="loading"
        :items-per-page="10"
        class="elevation-0"
      >
        <template v-slot:item.icon="{ item }">
          <v-img
            v-if="item.icon"
            :src="item.icon"
            width="48"
            height="48"
            contain
            class="rounded"
          />

          <v-icon v-else size="32" color="grey">
            mdi-book-open-page-variant
          </v-icon>
        </template>

        <template v-slot:item.name="{ item }">
          <div class="font-weight-medium">
            {{ item.name }}
          </div>

          <small class="grey--text">
            {{ item.slug }}
          </small>

          <div class="mt-1">
            <v-chip
              v-for="lang in ['en', 'si', 'ta']"
              :key="lang"
              x-small
              class="mr-1"
              :color="hasTranslation(item, lang) ? 'success' : 'grey'"
              text-color="white"
            >
              {{ lang.toUpperCase() }}
            </v-chip>
          </div>
        </template>

        <template v-slot:item.category="{ item }">
          {{ item.category ? item.category.name : '—' }}
        </template>

        <template v-slot:item.is_active="{ item }">
          <v-chip
            small
            :color="item.is_active ? 'success' : 'grey'"
            text-color="white"
          >
            {{ item.is_active ? 'Active' : 'Inactive' }}
          </v-chip>
        </template>

        <template v-slot:item.actions="{ item }">
          <v-btn icon small @click="editExam(item)">
            <v-icon small>
              mdi-pencil
            </v-icon>
          </v-btn>

          <v-btn
            icon
            small
            color="error"
            @click="confirmDelete(item)"
          >
            <v-icon small>
              mdi-delete
            </v-icon>
          </v-btn>
        </template>

        <template v-slot:no-data>
          <div class="pa-6 text-center grey--text">
            No government exams found.
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- Create / Edit Dialog -->
    <v-dialog v-model="dialog" max-width="600">
      <v-card>
        <v-card-title>
          {{ isEdit ? 'Edit Government Exam' : 'Register Government Exam' }}
          <v-spacer />
          <v-btn icon @click="closeExamDialog">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-divider />

        <v-card-text class="pt-5">
          <v-form ref="examForm" v-model="valid">
            <v-select
              v-model="form.category_id"
              :items="categories"
              item-text="name"
              item-value="id"
              label="Exam Category"
              outlined
              dense
              :rules="[rules.required]"
              required
            />

            <!-- Multilingual Exam Details -->
            <div class="mb-4">
              <v-tabs
                v-model="languageTab"
                background-color="transparent"
                grow
                show-arrows
              >
                <v-tab>English</v-tab>
                <v-tab>සිංහල</v-tab>
                <v-tab>தமிழ்</v-tab>
              </v-tabs>

              <v-tabs-items v-model="languageTab">
                <!-- English -->
                <v-tab-item>
                  <v-card flat>
                    <v-card-text class="px-0">
                      <v-text-field
                        v-model="form.translations.en.name"
                        label="Exam Name (English)"
                        outlined
                        dense
                        :rules="[rules.required]"
                        required
                      />

                      <v-textarea
                        v-model="form.translations.en.description"
                        label="Description (English)"
                        outlined
                        dense
                        rows="3"
                        auto-grow
                      />
                    </v-card-text>
                  </v-card>
                </v-tab-item>

                <!-- Sinhala -->
                <v-tab-item>
                  <v-card flat>
                    <v-card-text class="px-0">
                      <v-text-field
                        v-model="form.translations.si.name"
                        label="විභාගයේ නම (සිංහල)"
                        outlined
                        dense
                      />

                      <v-textarea
                        v-model="form.translations.si.description"
                        label="විස්තරය (සිංහල)"
                        outlined
                        dense
                        rows="3"
                        auto-grow
                      />
                    </v-card-text>
                  </v-card>
                </v-tab-item>

                <!-- Tamil -->
                <v-tab-item>
                  <v-card flat>
                    <v-card-text class="px-0">
                      <v-text-field
                        v-model="form.translations.ta.name"
                        label="தேர்வின் பெயர் (தமிழ்)"
                        outlined
                        dense
                      />

                      <v-textarea
                        v-model="form.translations.ta.description"
                        label="விளக்கம் (தமிழ்)"
                        outlined
                        dense
                        rows="3"
                        auto-grow
                      />
                    </v-card-text>
                  </v-card>
                </v-tab-item>
              </v-tabs-items>
            </div>

            <!-- Exam Image -->
            <div class="mb-4">
              <div class="text-subtitle-2 mb-2">
                Exam Image
              </div>

              <v-img
                v-if="form.icon_preview || form.existing_icon"
                :src="form.icon_preview || form.existing_icon"
                max-width="180"
                max-height="140"
                contain
                class="mb-3 rounded"
              />

              <v-file-input
                v-model="form.icon_file"
                label="Upload Exam Image"
                accept="image/png,image/jpeg,image/webp"
                prepend-icon="mdi-image"
                outlined
                dense
                show-size
                clearable
                @change="onExamImageSelected"
              />
            </div>

            <v-select
              v-model="form.exam_type"
              :items="examTypes"
              label="Exam Type"
              outlined
              dense
              clearable
              placeholder="Select Exam Type"
            />

            <v-switch
              v-model="form.is_active"
              label="Active"
              color="success"
              inset
            />
          </v-form>
        </v-card-text>

        <v-divider />

        <v-card-actions class="pa-4">
          <v-spacer />
          <v-btn text @click="closeExamDialog">
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            :loading="saving"
            :disabled="!valid || saving"
            @click="saveExam"
          >
            {{ isEdit ? 'Update Exam' : 'Save Exam' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Delete Confirmation -->
    <v-dialog v-model="deleteDialog" max-width="400">
      <v-card>
        <v-card-title>Delete Exam?</v-card-title>
        <v-card-text>
          Are you sure you want to delete
          <strong>{{ selectedExam ? selectedExam.name : '' }}</strong>?
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="deleteDialog = false">
            Cancel
          </v-btn>
          <v-btn
            color="error"
            :loading="deleting"
            @click="deleteExam"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Snackbar -->
    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      timeout="3000"
    >
      {{ snackbar.message }}
      <template v-slot:action="{ attrs }">
        <v-btn text v-bind="attrs" @click="snackbar.show = false">
          Close
        </v-btn>
      </template>
    </v-snackbar>
  </v-container>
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

      categories: [],
      exams: [],
      filterCategory: null,
      selectedExam: null,

      headers: [
        { text: 'Image', value: 'icon', sortable: false, width: '90px' },
        { text: 'Exam Name', value: 'name' },
        { text: 'Category', value: 'category' },
        { text: 'Exam Type', value: 'exam_type' },
        { text: 'Status', value: 'is_active' },
        { text: 'Actions', value: 'actions', sortable: false, align: 'end' }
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
        required: value => !!value || 'This field is required'
      },

      snackbar: {
        show: false,
        message: '',
        color: 'success'
      }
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
        const params = {}

        if (this.filterCategory) {
          params.category_id = this.filterCategory
        }

        const response = await this.$axios.get(
          '/admin/government-exams',
          { params }
        )

        const result = response.data.data

        this.exams = Array.isArray(result)
          ? result
          : (result.data || [])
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
        this.languageTab = 0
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
          await this.$axios.post(
            '/admin/government-exams',
            formData
          )

          this.notify('Government exam created successfully')
        }

        this.closeExamDialog()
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
