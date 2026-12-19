<script setup lang="ts">
import { computed } from 'vue'
import { subjects, type SubjectCode } from '../data/subjects'
import { usePracticeStore } from '../stores/practice'

const store = usePracticeStore()
const active = computed<SubjectCode>(() => store.subject)
</script>

<template>
  <div class="subj-switch" role="tablist" aria-label="选择科目">
    <q-btn
      v-for="s in subjects"
      :key="s.code"
      class="subj-btn"
      :class="{ 'is-on': active === s.code }"
      :icon="s.icon"
      :label="s.label"
      no-caps
      rounded
      role="tab"
      :aria-selected="active === s.code"
      :unelevated="active === s.code"
      :outline="active !== s.code"
      :color="active === s.code ? 'primary' : 'grey-7'"
      :text-color="active === s.code ? 'white' : 'grey-9'"
      @click="store.setSubject(s.code)"
    />
  </div>
</template>

<style scoped>
.subj-switch {
  display: flex;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 0;
}
.subj-btn {
  flex: 1 1 0;
  min-height: 46px;
  min-width: 44px;
  padding: 0 14px;
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.5px;
}
.subj-btn :deep(.q-icon) {
  font-size: 22px;
  margin-right: 6px;
}
.subj-btn.is-on {
  box-shadow: 0 6px 14px rgba(242, 130, 47, 0.3);
}
@media (min-width: 768px) {
  .subj-switch {
    max-width: 340px;
  }
}
</style>
