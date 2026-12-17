
<template>
  <div>
    <ManualQuizEntry />
  </div>
</template>

<script>
import ManualQuizEntry from '~/pages/questions/quiz-entry.vue'

export default {
  name: 'TeacherManualQuizEntry',

  layout: 'teacher',

  middleware: 'auth',

  components: {
    ManualQuizEntry
  }
}
</script>
