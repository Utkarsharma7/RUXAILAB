import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import store from '@/store'
import UsabilityResults from '@/ux/Heuristic/components/manager/UsabilityResults.vue'
import en from '@/app/plugins/locales/en.json'

jest.mock('@/store', () => ({
  __esModule: true,
  default: { getters: {}, state: { Answer: {} } },
}))

jest.mock('vue-router', () => ({
  ...jest.requireActual('vue-router'),
  useRouter: () => ({ push: jest.fn() }),
}))

const OPTIONS = [
  { text: 'Fully met', value: 2, timestamp: 1 },
  { text: 'Partly met', value: 1, timestamp: 2 },
  { text: 'Not met', value: 0, timestamp: 3 },
]

const option = (index) => ({
  mode: 'customOptions',
  custom: OPTIONS[index],
  text: OPTIONS[index].text,
  value: OPTIONS[index].value,
})

const frequencySeverity = (frequency, severity) => ({
  mode: 'frequencySeverity',
  frequency,
  severity,
  text: `Frequency: ${frequency} | Severity: ${severity}`,
  value: { frequency, severity },
})

// One answered question per heuristic.
const evaluation = (userDocId, answers) => ({
  userDocId,
  submitted: true,
  lastUpdate: 1,
  heuristicQuestions: answers.map((heuristicAnswer, heuristicId) => ({
    heuristicId,
    heuristicTotal: 1,
    heuristicQuestions: [{ heuristicId: 0, heuristicAnswer }],
  })),
})

const invited = (count) =>
  Array.from({ length: count }, (_, index) => ({
    userDocId: `evaluator-${index}`,
    email: `evaluator-${index}@example.com`,
    invited: true,
    accepted: false,
  }))

const mountCard = ({ testOptions, cooperators, evaluations = [] }) => {
  const test = {
    id: 'study-1',
    testOptions,
    cooperators,
    studyMode: null,
    useWeights: false,
    useFrequency: testOptions.length === 0,
    useSeverity: testOptions.length === 0,
  }
  store.getters.test = test
  store.getters.testAnswerDocument = {
    type: 'HEURISTIC',
    heuristicAnswers: Object.fromEntries(
      evaluations.map((answer) => [answer.userDocId, answer]),
    ),
  }

  return mount(UsabilityResults, {
    props: { test },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
      stubs: {
        'v-card': { template: '<div><slot /></div>' },
        'v-card-title': { template: '<div><slot /></div>' },
        'v-icon': true,
        'v-progress-circular': {
          props: ['color'],
          template:
            '<div class="usability-ring" :data-color="color"><slot /></div>',
        },
      },
    },
  })
}

const ring = (wrapper) => wrapper.find('.usability-ring')

describe('UsabilityResults', () => {
  it('counts the evaluations the score is based on, not everyone invited', () => {
    const wrapper = mountCard({
      testOptions: OPTIONS,
      cooperators: invited(4),
      evaluations: [
        evaluation('evaluator-0', [option(0), option(0)]),
        evaluation('evaluator-1', [option(0), option(1)]),
      ],
    })

    expect(ring(wrapper).text()).toBe('87.5%')
    expect(wrapper.text()).toContain('Excellent Usability')
    expect(wrapper.text()).toMatch(/Based on\s+2\s+evaluations/)
  })

  it('shows no score when evaluators answer with frequency and severity', () => {
    const wrapper = mountCard({
      testOptions: [],
      cooperators: invited(4),
      evaluations: [
        evaluation('evaluator-0', [frequencySeverity(2, 3)]),
        evaluation('evaluator-1', [frequencySeverity(3, 1)]),
      ],
    })

    expect(ring(wrapper).text()).toBe('—')
    expect(ring(wrapper).attributes('data-color')).toBe('grey')
    expect(wrapper.text()).not.toContain('Needs Improvement')
    expect(wrapper.text()).toMatch(/Based on\s+2\s+evaluations/)
  })

  it('waits for the first evaluation instead of showing 0%', () => {
    const wrapper = mountCard({
      testOptions: OPTIONS,
      cooperators: invited(3),
    })

    expect(ring(wrapper).text()).toBe('—')
    expect(wrapper.text()).toContain('Waiting for participants')
    expect(wrapper.text()).not.toContain('Needs Improvement')
    expect(wrapper.text()).not.toContain('Based on')
  })

  it('still flags a low score from scored options', () => {
    const wrapper = mountCard({
      testOptions: OPTIONS,
      cooperators: invited(2),
      evaluations: [
        evaluation('evaluator-0', [option(1), option(2)]),
        evaluation('evaluator-1', [option(2), option(1)]),
      ],
    })

    expect(ring(wrapper).text()).toBe('25%')
    expect(ring(wrapper).attributes('data-color')).toBe('error')
    expect(wrapper.text()).toContain('Needs Improvement')
    expect(wrapper.text()).toMatch(/Based on\s+2\s+evaluations/)
  })
})
