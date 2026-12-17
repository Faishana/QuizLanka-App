<template>
  <div>
    <ManualQuizzes />
  </div>
</template>

<script>
import ManualQuizzes from '~/pages/questions/manual-quizzes.vue'

export default {
  name: 'TeacherManualQuizzes',
  layout: 'teacher',
  middleware: 'auth',
  components: {
    ManualQuizzes
  }
}
</script>
