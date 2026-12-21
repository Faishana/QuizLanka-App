<template>
  <div>
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <h1 class="page-title">
          News &amp; Gazette
        </h1>
        <p class="page-subtitle">
          Publish news articles and government gazette notices for students. News has an image, and a gazette has a PDF.
        </p>
      </div>

      <v-btn class="create-btn" large @click="openCreateDialog">
        <v-icon left size="18">
          mdi-plus
        </v-icon>
        Add news or gazette
      </v-btn>
    </div>

    <v-card class="panel-card" flat>
      <!-- ============ TOOLBAR ============ -->
      <div class="toolbar">
        <v-btn-toggle
          v-model="typeToggle"
          mandatory
          dense
          class="seg"
          aria-label="Filter by type"
        >
          <v-btn value="all">
            All
          </v-btn>
          <v-btn value="news">
            News
          </v-btn>
          <v-btn value="gazette">
            Gazette
          </v-btn>
        </v-btn-toggle>

        <div class="toolbar-right">
          <v-select
            v-model="filters.is_active"
            :items="statusOptions"
            placeholder="All statuses"
            prepend-inner-icon="mdi-toggle-switch-outline"
            outlined
            dense
            hide-details
            clearable
            class="dark-field status-field"
            @change="applyFilters"
          />

          <v-text-field
            v-model="filters.search"
            placeholder="Search, then press Enter"
            prepend-inner-icon="mdi-magnify"
            outlined
            dense
            hide-details
            clearable
            class="dark-field search-field"
            @keyup.enter="applyFilters"
            @click:clear="onSearchCleared"
          />

          <v-btn outlined class="search-btn" :loading="loading" @click="applyFilters">
            Search
          </v-btn>

          <v-btn
            v-if="hasActiveFilters"
            text
            class="cancel-btn"
            @click="resetFilters"
          >
            Reset
          </v-btn>
        </div>
      </div>

      <!-- ============ TABLE ============ -->
      <v-data-table
        :headers="headers"
        :items="items"
        :loading="loading"
        :options.sync="tableOptions"
        :server-items-length="totalItems"
        :footer-props="{
          'items-per-page-options': [10, 15, 25, 50],
          'items-per-page-text': 'Records per page'
        }"
        loading-text="Loading records…"
        class="dark-table"
        @update:options="onTableOptionsChange"
      >
        <template v-slot:item.type="{ item }">
          <span class="type-chip" :class="item.type === 'news' ? 'is-news' : 'is-gazette'">
            <v-icon size="14">
              {{ item.type === 'news' ? 'mdi-newspaper-variant-outline' : 'mdi-file-document-outline' }}
            </v-icon>
            {{ item.type === 'news' ? 'News' : 'Gazette' }}
          </span>
        </template>

        <template v-slot:item.title="{ item }">
          <div class="title-cell">
            <div class="cell-name">
              {{ getMainTitle(item) }}
            </div>
            <div class="cell-sub">
              ID {{ item.id }}
            </div>

            <div class="lang-group">
              <v-tooltip v-for="loc in languages" :key="loc.code" top>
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
        </template>

        <template v-slot:item.media="{ item }">
          <v-img
            v-if="item.type === 'news' && item.image"
            :src="item.image"
            width="52"
            height="52"
            class="media-thumb"
          />

          <v-btn
            v-else-if="item.type === 'gazette' && item.pdf"
            small
            depressed
            class="pdf-btn"
            :href="item.pdf"
            target="_blank"
            rel="noopener"
          >
            <v-icon left small>
              mdi-file-pdf-box
            </v-icon>
            Open PDF
          </v-btn>

          <span v-else class="muted">No file</span>
        </template>

        <template v-slot:item.is_active="{ item }">
          <span class="status-pill" :class="item.is_active ? 'is-on' : 'is-off'">
            <span class="status-dot" />
            {{ item.is_active ? 'Active' : 'Inactive' }}
          </span>
        </template>

        <template v-slot:item.published_at="{ item }">
          <span v-if="item.published_at" class="date-text">
            {{ formatDate(item.published_at) }}
          </span>
          <span v-else class="muted">Not scheduled</span>
        </template>

        <template v-slot:item.actions="{ item }">
          <div class="actions-cell">
            <v-tooltip top>
              <template v-slot:activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="icon-btn edit"
                  aria-label="Edit record"
                  v-bind="attrs"
                  v-on="on"
                  @click="editItem(item)"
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
                  aria-label="Delete record"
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
              mdi-newspaper-variant-outline
            </v-icon>
            <div class="empty-title">
              {{ hasActiveFilters ? 'Nothing matches your filters' : 'No news or gazettes yet' }}
            </div>
            <div class="empty-text">
              {{ hasActiveFilters ? 'Try a different search or reset the filters.' : 'Add your first news article or gazette notice.' }}
            </div>
            <v-btn
              v-if="hasActiveFilters"
              small
              text
              class="cancel-btn mt-2"
              @click="resetFilters"
            >
              Reset filters
            </v-btn>
            <v-btn v-else class="create-btn mt-4" @click="openCreateDialog">
              <v-icon left size="18">
                mdi-plus
              </v-icon>
              Add news or gazette
            </v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- ============ CREATE / EDIT DIALOG ============ -->
    <v-dialog v-model="formDialog" max-width="860" persistent scrollable>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <div>
            {{ editMode ? 'Edit news / gazette' : 'Add news / gazette' }}
            <div class="dialog-sub">
              {{ editMode ? 'Update the details below and save your changes.' : 'Choose a type, then fill in all three languages.' }}
            </div>
          </div>
          <v-spacer />
          <v-btn icon small aria-label="Close" :disabled="saving" @click="closeDialog">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="dialog-body">
          <v-form ref="form" v-model="formValid">
            <!-- 1. Basics -->
            <section class="form-section">
              <h3 class="section-title">
                Type and publishing
              </h3>

              <v-row dense class="mt-2">
                <v-col cols="12" md="4">
                  <v-select
                    v-model="form.type"
                    :items="typeOptions"
                    label="Content type"
                    outlined
                    dense
                    :disabled="editMode"
                    :hint="editMode ? 'The type can’t be changed after creation.' : ''"
                    :persistent-hint="editMode"
                    :rules="[rules.required]"
                    class="dark-field"
                    @change="onTypeChange"
                  />
                </v-col>

                <v-col cols="12" md="4">
                  <v-select
                    v-model="form.is_active"
                    :items="[
                      { text: 'Active', value: true },
                      { text: 'Inactive', value: false }
                    ]"
                    label="Status"
                    outlined
                    dense
                    class="dark-field"
                  />
                </v-col>

                <v-col cols="12" md="4">
                  <v-text-field
                    v-model="form.published_at"
                    label="Publish date and time"
                    type="datetime-local"
                    outlined
                    dense
                    clearable
                    hint="Leave empty for no scheduled date."
                    persistent-hint
                    class="dark-field"
                  />
                </v-col>
              </v-row>
            </section>

            <!-- 2. Translations -->
            <section class="form-section">
              <h3 class="section-title">
                {{ form.type === 'news' ? 'News text' : 'Gazette text' }}
              </h3>
              <p class="section-hint">
                All three languages are required. A tick means that language is complete.
              </p>

              <v-tabs
                v-model="languageTab"
                background-color="transparent"
                color="var(--ql-accent)"
                grow
                class="lang-tabs mb-4"
              >
                <v-tab v-for="loc in languages" :key="loc.code" class="lang-tab">
                  {{ loc.label }}
                  <v-icon
                    size="15"
                    class="ml-2"
                    :color="tabIncomplete(loc.code) ? 'var(--ql-amber-text)' : 'var(--ql-green-text)'"
                  >
                    {{ tabIncomplete(loc.code) ? 'mdi-alert-circle-outline' : 'mdi-check-circle' }}
                  </v-icon>
                </v-tab>
              </v-tabs>

              <v-tabs-items v-model="languageTab" class="transparent-items">
                <!-- English -->
                <v-tab-item eager>
                  <template v-if="form.type === 'news'">
                    <v-text-field
                      v-model="form.translations.en.topic"
                      label="News topic (English)"
                      outlined
                      dense
                      :rules="[rules.required]"
                      class="dark-field mt-1"
                    />
                    <v-textarea
                      v-model="form.translations.en.content"
                      label="News content (English)"
                      outlined
                      dense
                      rows="5"
                      :rules="[rules.required]"
                      class="dark-field"
                    />
                  </template>

                  <template v-else>
                    <v-text-field
                      v-model="form.translations.en.title"
                      label="Gazette title (English)"
                      outlined
                      dense
                      :rules="[rules.required]"
                      class="dark-field mt-1"
                    />
                    <v-textarea
                      v-model="form.translations.en.note"
                      label="Short note (English)"
                      outlined
                      dense
                      rows="4"
                      :rules="[rules.required]"
                      class="dark-field"
                    />
                  </template>
                </v-tab-item>

                <!-- Sinhala -->
                <v-tab-item eager>
                  <template v-if="form.type === 'news'">
                    <v-text-field
                      v-model="form.translations.si.topic"
                      label="පුවත් මාතෘකාව"
                      outlined
                      dense
                      :rules="[rules.required]"
                      class="dark-field mt-1"
                    />
                    <v-textarea
                      v-model="form.translations.si.content"
                      label="පුවත් විස්තරය"
                      outlined
                      dense
                      rows="5"
                      :rules="[rules.required]"
                      class="dark-field"
                    />
                  </template>

                  <template v-else>
                    <v-text-field
                      v-model="form.translations.si.title"
                      label="ගැසට් නිවේදනයේ මාතෘකාව"
                      outlined
                      dense
                      :rules="[rules.required]"
                      class="dark-field mt-1"
                    />
                    <v-textarea
                      v-model="form.translations.si.note"
                      label="කෙටි විස්තරය"
                      outlined
                      dense
                      rows="4"
                      :rules="[rules.required]"
                      class="dark-field"
                    />
                  </template>
                </v-tab-item>

                <!-- Tamil -->
                <v-tab-item eager>
                  <template v-if="form.type === 'news'">
                    <v-text-field
                      v-model="form.translations.ta.topic"
                      label="செய்தி தலைப்பு"
                      outlined
                      dense
                      :rules="[rules.required]"
                      class="dark-field mt-1"
                    />
                    <v-textarea
                      v-model="form.translations.ta.content"
                      label="செய்தி உள்ளடக்கம்"
                      outlined
                      dense
                      rows="5"
                      :rules="[rules.required]"
                      class="dark-field"
                    />
                  </template>

                  <template v-else>
                    <v-text-field
                      v-model="form.translations.ta.title"
                      label="வர்த்தமானி தலைப்பு"
                      outlined
                      dense
                      :rules="[rules.required]"
                      class="dark-field mt-1"
                    />
                    <v-textarea
                      v-model="form.translations.ta.note"
                      label="குறுகிய குறிப்பு"
                      outlined
                      dense
                      rows="4"
                      :rules="[rules.required]"
                      class="dark-field"
                    />
                  </template>
                </v-tab-item>
              </v-tabs-items>
            </section>

            <!-- 3. Attachment -->
            <section class="form-section">
              <template v-if="form.type === 'news'">
                <h3 class="section-title">
                  News image
                </h3>
                <p class="section-hint">
                  Optional. Shown with the article in the app.
                </p>

                <div v-if="imagePreview" class="image-preview">
                  <v-img :src="imagePreview" width="120" height="80" contain />
                  <span>{{ form.image ? 'New image' : 'Current image' }}</span>
                </div>

                <v-file-input
                  v-model="form.image"
                  label="Upload news image"
                  accept="image/*"
                  prepend-icon=""
                  prepend-inner-icon="mdi-image-outline"
                  outlined
                  dense
                  show-size
                  clearable
                  class="dark-field"
                  @change="onImageChange"
                />
              </template>

              <template v-else>
                <h3 class="section-title">
                  Gazette PDF
                </h3>
                <p class="section-hint">
                  {{ editMode ? 'Upload a new PDF only if you want to replace the current one.' : 'Required. Upload the official gazette document.' }}
                </p>

                <v-file-input
                  v-model="form.pdf"
                  label="Upload gazette PDF"
                  accept=".pdf,application/pdf"
                  prepend-icon=""
                  prepend-inner-icon="mdi-file-pdf-box"
                  outlined
                  dense
                  show-size
                  clearable
                  :rules="!editMode ? [rules.required] : []"
                  class="dark-field"
                />

                <v-btn
                  v-if="existingPdf && !form.pdf"
                  small
                  depressed
                  class="pdf-btn mb-3"
                  :href="existingPdf"
                  target="_blank"
                  rel="noopener"
                >
                  <v-icon left small>
                    mdi-file-pdf-box
                  </v-icon>
                  View current PDF
                </v-btn>
              </template>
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
            @click="saveItem"
          >
            {{ editMode ? 'Save changes' : 'Publish record' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ DELETE CONFIRM ============ -->
    <v-dialog v-model="deleteDialog" max-width="420" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          Delete this record?
        </v-card-title>
        <v-card-text class="delete-text">
          <strong>{{ deletingItem ? getMainTitle(deletingItem) : '' }}</strong>
          will be removed. This can’t be undone.
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="deleting" @click="deleteDialog = false">
            Keep record
          </v-btn>
          <v-btn
            class="danger-btn"
            :loading="deleting"
            :disabled="deleting"
            @click="deleteItem"
          >
            Delete record
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Snackbar -->
    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      timeout="3500"
      top
      right
    >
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
const emptyTranslations = () => ({
  en: { topic: '', content: '', title: '', note: '' },
  si: { topic: '', content: '', title: '', note: '' },
  ta: { topic: '', content: '', title: '', note: '' }
})

const emptyForm = () => ({
  type: 'news',
  is_active: true,
  published_at: '',
  image: null,
  pdf: null,
  translations: emptyTranslations()
})

export default {
  name: 'NewsGazettesPage',

  data () {
    return {
      loading: false,
      saving: false,
      deleting: false,

      items: [],
      totalItems: 0,

      filters: {
        search: '',
        type: null,
        is_active: null
      },

      tableOptions: {
        page: 1,
        itemsPerPage: 15,
        sortBy: ['created_at'],
        sortDesc: [true]
      },

      // Sorting is done by the server, so column sorting is switched off.
      headers: [
        { text: 'Type', value: 'type', width: 130, sortable: false },
        { text: 'Title / topic', value: 'title', sortable: false },
        { text: 'File', value: 'media', sortable: false },
        { text: 'Status', value: 'is_active', width: 120, sortable: false },
        { text: 'Publish date', value: 'published_at', width: 180, sortable: false },
        { text: 'Actions', value: 'actions', sortable: false, align: 'end', width: 110 }
      ],

      languages: [
        { code: 'en', name: 'English', label: 'English' },
        { code: 'si', name: 'Sinhala', label: 'සිංහල' },
        { code: 'ta', name: 'Tamil', label: 'தமிழ்' }
      ],

      typeOptions: [
        { text: 'News', value: 'news' },
        { text: 'Gazette', value: 'gazette' }
      ],

      statusOptions: [
        { text: 'Active', value: 1 },
        { text: 'Inactive', value: 0 }
      ],

      formDialog: false,
      deleteDialog: false,
      editMode: false,
      editingId: null,
      deletingItem: null,

      form: emptyForm(),
      formValid: false,
      languageTab: 0,

      imagePreview: null,
      existingPdf: null,

      snackbar: {
        show: false,
        message: '',
        color: 'success'
      },

      rules: {
        required: (value) => {
          return !!value || 'This field is required.'
        }
      }
    }
  },

  computed: {
    typeToggle: {
      get () {
        return this.filters.type || 'all'
      },
      set (value) {
        this.filters.type = value === 'all' ? null : value
        this.applyFilters()
      }
    },

    hasActiveFilters () {
      return Boolean(
        this.filters.search ||
        this.filters.type ||
        (this.filters.is_active !== null && this.filters.is_active !== '')
      )
    }
  },

  watch: {
    'tableOptions.page' () {
      this.fetchItems()
    },
    'tableOptions.itemsPerPage' () {
      this.fetchItems()
    }
  },

  mounted () {
    this.fetchItems()
  },

  beforeDestroy () {
    this.revokePreview()
  },

  methods: {
    notify (message, color = 'success') {
      this.snackbar.message = message
      this.snackbar.color = color
      this.snackbar.show = true
    },

    /**
     * Apply filters from page 1.
     * If the page changes, the page watcher loads the data.
     */
    applyFilters () {
      if (this.tableOptions.page !== 1) {
        this.tableOptions.page = 1
      } else {
        this.fetchItems()
      }
    },

    onSearchCleared () {
      this.$nextTick(() => {
        this.filters.search = ''
        this.applyFilters()
      })
    },

    resetFilters () {
      this.filters.search = ''
      this.filters.type = null
      this.filters.is_active = null
      this.applyFilters()
    },

    async fetchItems () {
      this.loading = true

      try {
        const params = {
          page: this.tableOptions.page,
          per_page: this.tableOptions.itemsPerPage
        }

        if (this.filters.search) {
          params.search = this.filters.search
        }

        if (this.filters.type) {
          params.type = this.filters.type
        }

        if (
          this.filters.is_active !== null &&
          this.filters.is_active !== ''
        ) {
          params.is_active = this.filters.is_active
        }

        const response = await this.$axios.$get(
          '/admin/news-gazettes',
          { params }
        )

        const result = response.data || {}

        // Supports Laravel paginator and simple array responses.
        if (Array.isArray(result)) {
          this.items = result
          this.totalItems = result.length
        } else {
          this.items = result.data || []
          this.totalItems = result.total || this.items.length
        }
      } catch (error) {
        this.handleApiError(error, 'Unable to load news and gazettes.')
      } finally {
        this.loading = false
      }
    },

    onTableOptionsChange () {
      // Pagination watchers handle page and page-size changes.
    },

    getTranslation (item, locale) {
      const translations = item.translations || []

      if (Array.isArray(translations)) {
        return translations.find(t => t.locale === locale) || {}
      }

      return translations[locale] || {}
    },

    hasTranslation (item, locale) {
      const t = this.getTranslation(item, locale)
      return Boolean(item.type === 'news' ? t.topic : t.title)
    },

    getMainTitle (item) {
      const en = this.getTranslation(item, 'en')

      return item.type === 'news'
        ? (en.topic || 'Untitled News')
        : (en.title || 'Untitled Gazette')
    },

    /** True when a language tab still has an empty required field. */
    tabIncomplete (locale) {
      const t = this.form.translations[locale]
      const filled = v => Boolean(v && String(v).trim())

      return this.form.type === 'news'
        ? !(filled(t.topic) && filled(t.content))
        : !(filled(t.title) && filled(t.note))
    },

    formatDate (value) {
      if (!value) { return '—' }

      const date = new Date(value)

      if (isNaN(date.getTime())) { return value }

      return date.toLocaleString()
    },

    toDateTimeLocal (value) {
      if (!value) { return '' }

      const date = new Date(value)

      if (isNaN(date.getTime())) { return '' }

      const pad = number => String(number).padStart(2, '0')

      return (
        date.getFullYear() + '-' +
        pad(date.getMonth() + 1) + '-' +
        pad(date.getDate()) + 'T' +
        pad(date.getHours()) + ':' +
        pad(date.getMinutes())
      )
    },

    revokePreview () {
      if (this.imagePreview && this.imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(this.imagePreview)
      }
    },

    openCreateDialog () {
      this.editMode = false
      this.editingId = null
      this.form = emptyForm()
      this.languageTab = 0
      this.revokePreview()
      this.imagePreview = null
      this.existingPdf = null
      this.formDialog = true

      this.$nextTick(() => {
        if (this.$refs.form) { this.$refs.form.resetValidation() }
      })
    },

    closeDialog () {
      if (this.saving) { return }

      this.formDialog = false
      this.revokePreview()
      this.imagePreview = null
      this.existingPdf = null
    },

    onTypeChange () {
      this.form.image = null
      this.form.pdf = null
      this.revokePreview()
      this.imagePreview = null
      this.existingPdf = null

      this.$nextTick(() => {
        if (this.$refs.form) { this.$refs.form.resetValidation() }
      })
    },

    onImageChange (file) {
      this.revokePreview()

      this.imagePreview = file ? URL.createObjectURL(file) : null
    },

    async editItem (item) {
      this.loading = true

      try {
        const response = await this.$axios.$get(
          `/admin/news-gazettes/${item.id}`
        )

        const record = response.data || response

        this.editMode = true
        this.editingId = record.id

        const translations = emptyTranslations()

        ;['en', 'si', 'ta'].forEach((locale) => {
          const translation = this.getTranslation(record, locale)

          translations[locale] = {
            topic: translation.topic || '',
            content: translation.content || '',
            title: translation.title || '',
            note: translation.note || ''
          }
        })

        this.form = {
          type: record.type,
          is_active: !!record.is_active,
          published_at: this.toDateTimeLocal(record.published_at),
          image: null,
          pdf: null,
          translations
        }

        this.revokePreview()
        this.imagePreview = record.image || null
        this.existingPdf = record.pdf || null
        this.languageTab = 0
        this.formDialog = true

        this.$nextTick(() => {
          if (this.$refs.form) { this.$refs.form.resetValidation() }
        })
      } catch (error) {
        this.handleApiError(error, 'Unable to load the selected record.')
      } finally {
        this.loading = false
      }
    },

    buildFormData () {
      const data = new FormData()

      data.append('type', this.form.type)
      data.append('is_active', this.form.is_active ? '1' : '0')

      if (this.form.published_at) {
        data.append(
          'published_at',
          this.form.published_at.replace('T', ' ') + ':00'
        )
      } else {
        data.append('published_at', '')
      }

      ;['en', 'si', 'ta'].forEach((locale) => {
        const translation = this.form.translations[locale]

        if (this.form.type === 'news') {
          data.append(
            `translations[${locale}][topic]`,
            translation.topic || ''
          )
          data.append(
            `translations[${locale}][content]`,
            translation.content || ''
          )
        } else {
          data.append(
            `translations[${locale}][title]`,
            translation.title || ''
          )
          data.append(
            `translations[${locale}][note]`,
            translation.note || ''
          )
        }
      })

      if (this.form.type === 'news' && this.form.image) {
        data.append('image', this.form.image)
      }

      if (this.form.type === 'gazette' && this.form.pdf) {
        data.append('pdf', this.form.pdf)
      }

      return data
    },

    async saveItem () {
      if (this.saving) { return }

      const valid = this.$refs.form.validate()

      if (!valid) {
        // Jump to the first language that still has an empty field.
        const firstIncomplete = this.languages.findIndex(
          loc => this.tabIncomplete(loc.code)
        )

        if (firstIncomplete >= 0) {
          this.languageTab = firstIncomplete
        }

        this.notify('Please complete all required fields.', 'error')
        return
      }

      this.saving = true

      try {
        const payload = this.buildFormData()

        let response

        if (this.editMode) {
          // Laravel multipart update: POST with _method=PUT
          payload.append('_method', 'PUT')

          response = await this.$axios.$post(
            `/admin/news-gazettes/${this.editingId}`,
            payload
          )
        } else {
          response = await this.$axios.$post(
            '/admin/news-gazettes',
            payload
          )
        }

        if (!response || response.success !== true) {
          throw new Error(
            (response && response.message) || 'Unable to save the record.'
          )
        }

        this.notify(
          response.message ||
          (this.editMode ? 'Record updated successfully.' : 'Record created successfully.')
        )

        this.formDialog = false
        this.revokePreview()
        this.imagePreview = null
        this.existingPdf = null

        await this.fetchItems()
      } catch (error) {
        this.handleApiError(error, 'Unable to save the record.')
      } finally {
        this.saving = false
      }
    },

    confirmDelete (item) {
      this.deletingItem = item
      this.deleteDialog = true
    },

    async deleteItem () {
      if (!this.deletingItem || this.deleting) { return }

      this.deleting = true

      try {
        const response = await this.$axios.$delete(
          `/admin/news-gazettes/${this.deletingItem.id}`
        )

        if (response && response.success === false) {
          throw new Error(response.message || 'Unable to delete the record.')
        }

        this.notify(
          (response && response.message) || 'Record deleted successfully.'
        )

        this.deleteDialog = false
        this.deletingItem = null

        await this.fetchItems()
      } catch (error) {
        this.handleApiError(error, 'Unable to delete the record.')
      } finally {
        this.deleting = false
      }
    },

    handleApiError (error, fallback) {
      const responseData =
        error.response && error.response.data
          ? error.response.data
          : null

      let message = fallback

      if (responseData) {
        if (responseData.message) {
          message = responseData.message
        }

        if (responseData.errors) {
          const firstError = Object.values(responseData.errors)[0]

          if (Array.isArray(firstError) && firstError.length) {
            message = firstError[0]
          }
        }
      } else if (error.message) {
        message = error.message
      }

      this.notify(message, 'error')
      console.error('News/Gazette API Error:', error)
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
.search-btn {
  height: 40px !important;
  color: var(--ql-accent) !important;
  border-color: var(--ql-accent-border) !important;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}
.danger-btn {
  background: var(--ql-red) !important;
  color: #fff !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.pdf-btn {
  background: var(--ql-red-soft) !important;
  color: var(--ql-red) !important;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}
.icon-btn.edit   { color: var(--ql-amber-text) !important; }
.icon-btn.delete { color: var(--ql-red) !important; }
.icon-btn:hover  { background: var(--ql-hover); }
.icon-btn:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }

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
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1 1 520px;
  justify-content: flex-end;
  flex-wrap: wrap;
}
.status-field { flex: 0 1 180px; min-width: 150px; }
.search-field { flex: 0 1 280px; min-width: 200px; }

.seg { background: var(--ql-hover) !important; border-radius: 10px; padding: 3px; }
.seg .v-btn {
  height: 34px !important;
  border: 0 !important;
  border-radius: 8px !important;
  background: transparent !important;
  color: var(--ql-muted) !important;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}
.seg .v-btn--active { background: var(--ql-accent-soft) !important; color: var(--ql-accent) !important; }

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
.dark-field ::v-deep input[type='datetime-local'] { color-scheme: dark; }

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

.title-cell { min-width: 260px; max-width: 460px; }
.cell-name { color: var(--ql-text); font-weight: 600; font-size: 14.5px; line-height: 1.35; }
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

.type-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
}
.type-chip .v-icon { color: inherit !important; }
.type-chip.is-news    { background: var(--ql-blue-soft); color: var(--ql-blue-text); }
.type-chip.is-gazette { background: var(--ql-violet-soft); color: var(--ql-violet-text); }

.media-thumb {
  border-radius: 10px;
  border: 1px solid var(--ql-border-strong);
  background: var(--ql-hover);
}
.date-text { color: var(--ql-text-2); font-size: 13.5px; white-space: nowrap; }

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
  flex: 0 0 120px;
  border-radius: 10px;
  background: var(--ql-hover);
}

.delete-text { color: var(--ql-text-2) !important; font-size: 14.5px; }
.delete-text strong { color: var(--ql-text); }
</style>
