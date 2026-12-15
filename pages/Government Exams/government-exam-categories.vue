<template>
  <div>
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <h1 class="page-title">
          Government exam categories
        </h1>
        <p class="page-subtitle">
          Group government exams into categories, for example Recruitment or Competitive exams. Each exam you register is placed in one of these.
        </p>
      </div>

      <v-btn class="create-btn" large @click="openCreateDialog">
        <v-icon left size="18">
          mdi-plus
        </v-icon>
        Add category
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
          All categories
        </div>

        <v-text-field
          v-model="search"
          placeholder="Search categories"
          prepend-inner-icon="mdi-magnify"
          outlined
          dense
          hide-details
          clearable
          class="dark-field search-field"
        />
      </div>

      <!-- ============ TABLE ============ -->
      <v-data-table
        :headers="headers"
        :items="categories"
        :search="search"
        :custom-filter="customFilter"
        :loading="loading"
        :items-per-page="10"
        :footer-props="{ itemsPerPageOptions: [10, 25, 50], itemsPerPageText: 'Categories per page' }"
        loading-text="Loading categories…"
        class="dark-table"
      >
        <template v-slot:item.name="{ item }">
          <div class="name-cell">
            <span class="name-tile">
              <v-icon size="20" color="var(--ql-accent)">mdi-shape-outline</v-icon>
            </span>
            <div>
              <div class="cell-name">
                {{ item.name }}
              </div>
              <div class="cell-sub">
                {{ item.slug }}
              </div>
            </div>
          </div>
        </template>

        <template v-slot:item.description="{ item }">
          <div v-if="item.description" class="desc-text">
            {{ item.description }}
          </div>
          <span v-else class="muted">No description</span>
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
                  aria-label="Edit category"
                  v-bind="attrs"
                  v-on="on"
                  @click="editCategory(item)"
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
                  aria-label="Delete category"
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
              mdi-shape-outline
            </v-icon>
            <div class="empty-title">
              No categories yet
            </div>
            <div class="empty-text">
              Create a category before registering government exams.
            </div>
            <v-btn class="create-btn mt-4" @click="openCreateDialog">
              <v-icon left size="18">
                mdi-plus
              </v-icon>
              Add category
            </v-btn>
          </div>
        </template>

        <template v-slot:no-results>
          <div class="empty-state">
            <v-icon size="40" color="var(--ql-faint)">
              mdi-magnify-close
            </v-icon>
            <div class="empty-title">
              No matching categories
            </div>
            <div class="empty-text">
              Try a different search term.
            </div>
            <v-btn small text class="cancel-btn mt-2" @click="search = ''">
              Clear search
            </v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- ============ CREATE / EDIT DIALOG ============ -->
    <v-dialog v-model="dialog" max-width="560" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <div>
            {{ isEdit ? 'Edit category' : 'Add category' }}
            <div class="dialog-sub">
              {{ isEdit ? 'Update the details and save your changes.' : 'Give the category a clear name students and admins will recognise.' }}
            </div>
          </div>
          <v-spacer />
          <v-btn icon small aria-label="Close" :disabled="saving" @click="dialog = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="dialog-body">
          <v-form ref="categoryForm" v-model="valid" @submit.prevent="saveCategory">
            <v-text-field
              v-model="form.name"
              label="Category name"
              placeholder="e.g. Government Recruitment Exams"
              outlined
              dense
              autofocus
              :rules="[rules.required]"
              class="dark-field"
            />

            <v-textarea
              v-model="form.description"
              label="Description (optional)"
              placeholder="What kind of exams belong in this category?"
              outlined
              dense
              rows="3"
              auto-grow
              class="dark-field"
            />

            <div class="active-row">
              <div>
                <div class="active-title">
                  Active
                </div>
                <div class="muted">
                  Inactive categories are hidden from students.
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
          </v-form>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="saving" @click="dialog = false">
            Cancel
          </v-btn>
          <v-btn
            class="save-btn"
            :loading="saving"
            :disabled="saving"
            @click="saveCategory"
          >
            {{ isEdit ? 'Save changes' : 'Create category' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ DELETE CONFIRM ============ -->
    <v-dialog v-model="deleteDialog" max-width="420" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          Delete this category?
        </v-card-title>
        <v-card-text class="delete-text">
          <strong>{{ selectedCategory ? selectedCategory.name : '' }}</strong>
          will be removed. This can’t be undone.
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="deleting" @click="deleteDialog = false">
            Keep category
          </v-btn>
          <v-btn
            class="danger-btn"
            :loading="deleting"
            :disabled="deleting"
            @click="deleteCategory"
          >
            Delete category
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
  name: 'GovernmentExamCategoriesPage',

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

      categories: [],
      selectedCategory: null,

      headers: [
        { text: 'Category', value: 'name' },
        { text: 'Description', value: 'description' },
        { text: 'Status', value: 'is_active' },
        { text: 'Actions', value: 'actions', sortable: false, align: 'end' }
      ],

      form: {
        id: null,
        name: '',
        description: '',
        is_active: true
      },

      rules: {
        required: value => !!(value && value.trim()) || 'Category name is required'
      },

      snackbar: {
        show: false,
        message: '',
        color: 'success'
      }
    }
  },

  computed: {
    stats () {
      const total = this.categories.length
      const active = this.categories.filter(c => c.is_active).length
      return [
        { label: 'Total categories', value: total, icon: 'mdi-shape-outline', cls: 'blue' },
        { label: 'Active', value: active, icon: 'mdi-check-circle-outline', cls: 'green' },
        { label: 'Inactive', value: total - active, icon: 'mdi-pause-circle-outline', cls: 'red' }
      ]
    }
  },

  mounted () {
    this.loadCategories()
  },

  methods: {
    notify (message, color = 'success') {
      this.snackbar.message = message
      this.snackbar.color = color
      this.snackbar.show = true
    },

    customFilter (value, search, item) {
      const q = String(search || '').toLowerCase().trim()
      if (!q) {
        return true
      }
      return [item.name, item.slug, item.description].some(
        v => String(v || '').toLowerCase().includes(q)
      )
    },

    async loadCategories () {
      this.loading = true

      try {
        const response = await this.$axios.get('/admin/government-exam-categories')
        const result = response.data.data

        this.categories = Array.isArray(result)
          ? result
          : (result.data || [])
      } catch (error) {
        console.error('Load categories error:', error)
        this.notify(
          error.response?.data?.message || 'Failed to load categories',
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

    editCategory (category) {
      this.isEdit = true

      this.form = {
        id: category.id,
        name: category.name || '',
        description: category.description || '',
        is_active: Boolean(category.is_active)
      }

      this.dialog = true

      this.$nextTick(() => {
        if (this.$refs.categoryForm) {
          this.$refs.categoryForm.resetValidation()
        }
      })
    },

    resetForm () {
      this.form = {
        id: null,
        name: '',
        description: '',
        is_active: true
      }

      if (this.$refs.categoryForm) {
        this.$refs.categoryForm.resetValidation()
      }
    },

    async saveCategory () {
      const isValid = this.$refs.categoryForm.validate()

      if (!isValid) { return }

      this.saving = true

      try {
        const payload = {
          name: this.form.name,
          description: this.form.description,
          is_active: this.form.is_active
        }

        if (this.isEdit) {
          await this.$axios.put(
            `/admin/government-exam-categories/${this.form.id}`,
            payload
          )

          this.notify('Category updated successfully')
        } else {
          await this.$axios.post(
            '/admin/government-exam-categories',
            payload
          )

          this.notify('Category created successfully')
        }

        this.dialog = false
        await this.loadCategories()
      } catch (error) {
        console.error('Save category error:', error)
        this.notify(
          error.response?.data?.message || 'Failed to save category',
          'error'
        )
      } finally {
        this.saving = false
      }
    },

    confirmDelete (category) {
      this.selectedCategory = category
      this.deleteDialog = true
    },

    async deleteCategory () {
      if (!this.selectedCategory) { return }

      this.deleting = true

      try {
        await this.$axios.delete(
          `/admin/government-exam-categories/${this.selectedCategory.id}`
        )

        this.notify('Category deleted successfully')
        this.deleteDialog = false
        this.selectedCategory = null

        await this.loadCategories()
      } catch (error) {
        console.error('Delete category error:', error)
        this.notify(
          error.response?.data?.message || 'Failed to delete category',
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
  max-width: 580px;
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
.search-field { max-width: 320px; min-width: 220px; flex: 1 1 260px; }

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

.name-cell { display: flex; align-items: center; gap: 14px; min-width: 220px; }
.name-tile {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: var(--ql-accent-soft);
}
.cell-name { color: var(--ql-text); font-weight: 600; font-size: 14.5px; line-height: 1.3; }
.cell-sub { color: var(--ql-faint); font-size: 12px; margin-top: 2px; }
.desc-text {
  color: var(--ql-muted);
  max-width: 420px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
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
.dialog-body { padding: 16px 24px 8px !important; }
.dialog-actions {
  border-top: 1px solid var(--ql-row-line);
  padding: 12px 24px !important;
}
.active-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 14px;
  border: 1px solid var(--ql-border);
  border-radius: 10px;
}
.active-title { color: var(--ql-text-2); font-weight: 600; font-size: 14px; }
.delete-text { color: var(--ql-text-2) !important; font-size: 14.5px; }
.delete-text strong { color: var(--ql-text); }
</style>
