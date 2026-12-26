
<template>
  <div />
</template>

<script>
export default {
  middleware: 'auth',

  asyncData ({ redirect }) {
    return redirect('/dashboard')
  }
}
</script>
