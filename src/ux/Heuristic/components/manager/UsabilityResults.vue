<template>
  <v-card v-if="test" class="pa-4 mb-0" elevation="3" rounded="lg">
    <!-- Header con icono a la izquierda y título -->
    <div
      class="d-flex align-center mb-4 clickable-header"
      @click="navigateToAnswers"
    >
      <v-icon size="24" color="primary" class="header-icon"
        >mdi-chart-line</v-icon
      >
      <v-card-title class="text-h6 text-primary clickable-title">
        {{ $t('Dashboard.cards.results') }}
      </v-card-title>
    </div>

    <!-- Indicador de usabilidad -->
    <div class="usability-metric">
      <div class="d-flex align-center justify-center mb-3">
        <v-icon size="20" color="primary" class="mr-2">mdi-speedometer</v-icon>
        <span class="metric-label text-caption text-grey-darken-1">{{
          $t('Dashboard.cards.generalUsability')
        }}</span>
      </div>

      <!-- Circular progress indicator -->
      <div class="d-flex justify-center mb-3">
        <v-progress-circular
          :model-value="usabilityPercentage"
          size="80"
          width="8"
          :color="usabilityColor"
          :aria-label="`${$t('Dashboard.cards.generalUsability')}: ${usabilityLabel}`"
        >
          <span class="text-h5 font-weight-bold">{{ usabilityLabel }}</span>
        </v-progress-circular>
      </div>

      <!-- Status text -->
      <div class="text-center">
        <div
          v-if="usabilityStatusText"
          class="usability-status text-body-2 font-weight-medium"
          :class="usabilityStatusClass"
        >
          {{ usabilityStatusText }}
        </div>
        <div
          v-if="evaluationsCount > 0"
          class="text-caption text-grey-darken-1 mt-1"
        >
          {{ $t('Dashboard.cards.basedOn') }} {{ evaluationsCount }}
          {{ $t('Dashboard.cards.evaluations') }}
        </div>
      </div>
    </div>
  </v-card>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { statistics, finalResult } from '@/ux/Heuristic/utils/statistics'
import {
  HEURISTIC_ANSWER_MODE,
  resolveHeuristicAnswerMode,
} from '@/ux/Heuristic/utils/heuristicAnswerMode'

const props = defineProps({
  test: {
    type: Object,
    required: true,
  },
})

const router = useRouter()
const { t } = useI18n()

// Navigate to answers section
const navigateToAnswers = () => {
  if (props.test?.id) {
    router.push(`/heuristic/results/${props.test.id}`)
  }
}

// Computed properties
// Same evaluator results as the Results page: one per evaluator who answered.
const usabilityResult = computed(() => finalResult(statistics()))

const evaluationsCount = computed(() => usabilityResult.value.evaluators)

// The percentage compares answers with the study's answer options, so there is
// only a score when evaluators pick from those options (not with frequency and
// severity or weights) and someone has answered.
const hasScore = computed(
  () =>
    evaluationsCount.value > 0 &&
    resolveHeuristicAnswerMode(props.test) ===
      HEURISTIC_ANSWER_MODE.CUSTOM_OPTIONS,
)

const usabilityPercentage = computed(() =>
  hasScore.value ? Number.parseFloat(usabilityResult.value.average) || 0 : 0,
)

const usabilityLabel = computed(() =>
  hasScore.value ? `${usabilityPercentage.value}%` : '—',
)

const usabilityColor = computed(() => {
  if (!hasScore.value) return 'grey'
  const percentage = usabilityPercentage.value
  if (percentage >= 80) return 'success'
  if (percentage >= 60) return 'warning'
  return 'error'
})

const usabilityStatusText = computed(() => {
  if (evaluationsCount.value === 0) {
    return t('Dashboard.cards.waitingForParticipants')
  }
  if (!hasScore.value) return ''
  const percentage = usabilityPercentage.value
  if (percentage >= 80) return t('Dashboard.cards.excellentUsability')
  if (percentage >= 60) return t('Dashboard.cards.acceptableUsability')
  return t('Dashboard.cards.needsImprovement')
})

const usabilityStatusClass = computed(() => {
  if (!hasScore.value) return 'text-grey-darken-1'
  const percentage = usabilityPercentage.value
  if (percentage >= 80) return 'text-success'
  if (percentage >= 60) return 'text-warning'
  return 'text-error'
})
</script>

<style scoped>
.usability-metric {
  text-align: center;
  padding: 16px 0;
}

.metric-label {
  font-weight: 500;
}

.usability-status {
  margin-top: 8px;
}

.clickable-header {
  cursor: pointer;
  transition: all 0.2s ease;
}

.clickable-header:hover .header-icon {
  color: rgb(var(--v-theme-secondary)) !important;
}

.clickable-header:hover .clickable-title {
  color: rgb(var(--v-theme-secondary)) !important;
}

.header-icon {
  transition: color 0.2s ease;
}

.clickable-title {
  transition: color 0.2s ease;
}
</style>
