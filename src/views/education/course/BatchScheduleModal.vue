<template>
  <a-modal
    v-model:visible="visible"
    title="按「周课表」进行批量排课"
    :mask-closable="false"
    :esc-to-close="false"
    :width="700"
    :confirm-loading="loading"
    draggable
    @before-ok="handleSubmit"
    @close="reset"
  >
    <template #footer>
      <a-button @click="visible = false">取消</a-button>
      <a-button type="outline" @click="handleCheck">
        <template #icon><icon-search /></template>
        检查
      </a-button>
      <a-button type="primary" :loading="loading" @click="handleSubmit">
        确定
      </a-button>
    </template>
    <!-- 温馨提醒 -->
    <a-alert type="warning" style="margin-bottom: 20px">
      <template #icon><icon-exclamation-circle-fill /></template>
      <div>1. 此功能适合按周排课的机构，并且有大量固定时间预约的学生</div>
      <div>2. 排课前请先点击「周课表模板」编辑好模板再排课</div>
    </a-alert>

    <!-- 显示已选择的班级 -->
    <div v-if="selectedCourseNames.length > 0" style="margin-bottom: 20px">
      <div style="margin-bottom: 8px">
        <span style="color: #f53f3f">*</span>
        <span style="margin-left: 4px">选择班级</span>
      </div>
      <div style="display: flex; flex-wrap: wrap; gap: 8px">
        <a-tag
          v-for="name in selectedCourseNames"
          :key="name"
          color="blue"
          closable
          @close="handleRemoveCourse(name)"
        >
          {{ name }}
        </a-tag>
      </div>
    </div>

    <GiForm ref="formRef" v-model="form" :columns="columns">
      <template #startDate>
        <a-date-picker
          v-model="form.startDate"
          :disabled-date="disabledDate"
          placeholder="选择开始上课日期，请选择某周的周一"
          format="YYYY-MM-DD"
          style="width: 100%"
        />
      </template>
    </GiForm>

    <!-- 进度显示 -->
    <div v-if="progress.show" class="progress-container">
      <div class="progress-content">
        <div class="progress-header">
          <span class="progress-icon">
            <icon-loading v-if="loading" />
            <icon-check-circle-fill v-else style="color: #00b42a" />
          </span>
          <span class="progress-text">
            {{ loading ? '正在排课中，请稍候...' : '排课完成' }}
          </span>
        </div>
        <div class="progress-info">
          {{ progress.current }}/{{ progress.total }}
        </div>
        <a-progress
          :percent="progress.percent"
          :status="loading ? 'normal' : 'success'"
        />
      </div>
    </div>
  </a-modal>

  <!-- 结果对话框 -->
  <a-modal
    v-model:visible="resultVisible"
    title="批量排课完成"
    :width="900"
    :footer="false"
    @close="handleResultClose"
  >
    <div style="padding: 20px 0">
      <div style="margin-bottom: 20px; font-size: 16px">
        <div style="color: #00b42a; margin-bottom: 8px">
          <icon-check-circle-fill /> 成功创建：{{ result.successCount }} 个课程
        </div>
        <div v-if="result.failCount > 0" style="color: #f53f3f">
          <icon-close-circle-fill /> 失败/冲突：{{ result.failCount }} 个课程
        </div>
      </div>

      <!-- 成功详情 -->
      <div v-if="result.createdLessons && result.createdLessons.length > 0">
        <a-divider />
        <div style="font-weight: bold; margin-bottom: 12px; color: #00b42a">【成功详情】</div>
        <a-list :max-height="300" :scrollbar="true">
          <a-list-item
            v-for="(lesson, index) in result.createdLessons"
            :key="index"
          >
            <div style="color: #4e5969; font-size: 14px">
              {{ lesson.courseName }} - {{ lesson.lessonName }} - {{ formatDateTime(lesson.startTime) }} - {{ lesson.teacherName }}
            </div>
          </a-list-item>
        </a-list>
      </div>

      <!-- 冲突详情 -->
      <div v-if="result.conflictLessons && result.conflictLessons.length > 0">
        <a-divider />
        <div style="font-weight: bold; margin-bottom: 12px; color: #f53f3f">【冲突详情】</div>
        <a-list :max-height="300" :scrollbar="true">
          <a-list-item
            v-for="(conflict, index) in result.conflictLessons"
            :key="index"
          >
            <div style="color: #86909c; font-size: 14px">
              {{ conflict.courseName }} - {{ formatDateTime(conflict.conflictTime) }} - {{ conflict.conflictReason }}
            </div>
          </a-list-item>
        </a-list>
      </div>

      <div style="margin-top: 20px; text-align: right">
        <a-button type="primary" @click="handleResultClose">
          关闭
        </a-button>
      </div>
    </div>
  </a-modal>

  <!-- 检查结果对话框 -->
  <a-modal
    v-model:visible="checkResultVisible"
    title="排课情况检查"
    :width="900"
    :footer="false"
  >
    <div style="padding: 20px 0">
      <a-descriptions :column="3" bordered style="margin-bottom: 20px">
        <a-descriptions-item label="总课节数">
          <span style="font-size: 16px; font-weight: bold">{{ checkResult.totalLessons }}</span>
        </a-descriptions-item>
        <a-descriptions-item label="已排课">
          <span style="font-size: 16px; font-weight: bold; color: #00b42a">{{ checkResult.scheduledCount }}</span>
        </a-descriptions-item>
        <a-descriptions-item label="未排课">
          <span style="font-size: 16px; font-weight: bold; color: #ff7d00">{{ checkResult.unscheduledCount }}</span>
        </a-descriptions-item>
      </a-descriptions>

      <a-tabs default-active-key="all">
        <a-tab-pane key="all" title="全部课节">
          <a-table
            :data="checkResult.lessons"
            :pagination="{ pageSize: 10 }"
            :scroll="{ y: 400 }"
          >
            <template #columns>
              <a-table-column title="班级" data-index="courseName" :width="200" />
              <a-table-column title="上课时间" data-index="startTime" :width="180" />
              <a-table-column title="课节名称" data-index="lessonName" :width="250" />
              <a-table-column title="状态" data-index="isScheduled" :width="100">
                <template #cell="{ record }">
                  <a-tag v-if="record.isScheduled" color="green">已排课</a-tag>
                  <a-tag v-else color="orange">未排课</a-tag>
                </template>
              </a-table-column>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="scheduled" :title="`已排课 (${checkResult.scheduledCount})`">
          <a-table
            :data="checkResult.lessons.filter(l => l.isScheduled)"
            :pagination="{ pageSize: 10 }"
            :scroll="{ y: 400 }"
          >
            <template #columns>
              <a-table-column title="班级" data-index="courseName" :width="200" />
              <a-table-column title="上课时间" data-index="startTime" :width="180" />
              <a-table-column title="课节名称" data-index="lessonName" :width="250" />
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="unscheduled" :title="`未排课 (${checkResult.unscheduledCount})`">
          <a-table
            :data="checkResult.lessons.filter(l => !l.isScheduled)"
            :pagination="{ pageSize: 10 }"
            :scroll="{ y: 400 }"
          >
            <template #columns>
              <a-table-column title="班级" data-index="courseName" :width="200" />
              <a-table-column title="上课时间" data-index="startTime" :width="180" />
              <a-table-column title="课节名称" data-index="lessonName" :width="250" />
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>

      <div style="margin-top: 20px; text-align: right">
        <a-button type="primary" @click="checkResultVisible = false">
          关闭
        </a-button>
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { Message, Modal } from '@arco-design/web-vue'
import { IconExclamationCircleFill, IconCheckCircleFill, IconCloseCircleFill, IconSearch, IconLoading } from '@arco-design/web-vue/es/icon'
import { listCourse, batchScheduleCourse, checkScheduleStatus, type BatchScheduleResp, type CourseResp } from '@/apis/education/course'
import { type ColumnItem, GiForm } from '@/components/GiForm'
import { useResetReactive } from '@/hooks'
import dayjs, { type Dayjs } from 'dayjs'

const emit = defineEmits<{
  (e: 'save-success'): void
}>()

const visible = ref(false)
const loading = ref(false)
const formRef = ref<InstanceType<typeof GiForm>>()
const resultVisible = ref(false)
const checkResultVisible = ref(false)

// 班级选项
const courseOptions = ref<CourseResp[]>([])
const courseLoading = ref(false)
const selectedCourseNames = ref<string[]>([])

// 表单数据
const [form, resetForm] = useResetReactive({
  courseIds: [] as string[],
  startDate: '',
  weekCount: 1
})

// 进度信息
const progress = reactive({
  show: false,
  current: 0,
  total: 0,
  percent: 0
})

// 结果信息
const result = reactive<BatchScheduleResp>({
  successCount: 0,
  failCount: 0,
  totalSchedules: 0,
  conflictLessons: [],
  createdLessons: []
})

// 检查结果
const checkResult = reactive({
  totalLessons: 0,
  scheduledCount: 0,
  unscheduledCount: 0,
  lessons: [] as Array<{
    courseName: string
    startTime: string
    isScheduled: boolean
    lessonName?: string
  }>
})

// 表单列表
const columns = computed<ColumnItem[]>(() => {
  const cols: ColumnItem[] = []

  // 只有在没有预选班级时才显示班级选择字段
  if (selectedCourseNames.value.length === 0) {
    cols.push({
      label: '选择班级',
      field: 'courseIds',
      type: 'select',
      span: 24,
      props: {
        options: courseOptions.value,
        fieldNames: { label: 'name', value: 'id' },
        multiple: true,
        allowClear: true,
        allowSearch: true,
        placeholder: '请选择要排课的班级（可多选）',
        loading: courseLoading.value
      },
      rules: [{ required: true, message: '请选择班级' }]
    })
  }

  cols.push(
    {
      label: '开课日期',
      field: 'startDate',
      span: 24,
      rules: [
        { required: true, message: '请选择开课日期' },
        {
          validator: (value: string, callback: (error?: string) => void) => {
            if (!value) {
              callback()
              return
            }
            const date = dayjs(value)
            if (date.day() !== 1) {
              callback('开始日期必须是周一')
            } else {
              callback()
            }
          }
        }
      ]
    },
    {
      label: '循环周数',
      field: 'weekCount',
      type: 'input-number',
      span: 24,
      props: {
        placeholder: '请输入循环周数',
        min: 1,
        max: 52
      },
      rules: [
        { required: true, message: '请输入循环周数' },
        { type: 'number', min: 1, max: 52, message: '循环周数必须在1-52之间' }
      ]
    }
  )

  return cols
})

// 禁用日期函数
const disabledDate = (current: Date | string | number) => {
  if (!current) return false

  // 转换为 dayjs 对象
  const currentDate = dayjs(current)

  // 只允许选择周一
  return currentDate.day() !== 1
}

// 打开对话框
const open = async (preSelectedCourseIds: string[] = []) => {
  console.log('BatchScheduleModal.open 被调用', preSelectedCourseIds)

  try {
    visible.value = true
    console.log('visible 设置为 true')

    // 设置默认开课日期为本周一
    const today = dayjs()
    const currentDayOfWeek = today.day() // 0=周日, 1=周一, ..., 6=周六

    // 计算本周一的日期
    let daysToThisMonday = 0
    if (currentDayOfWeek === 0) {
      // 今天是周日，本周一是6天前
      daysToThisMonday = -6
    } else {
      // 其他情况：往前推到本周一
      daysToThisMonday = 1 - currentDayOfWeek
    }

    form.startDate = today.add(daysToThisMonday, 'day').format('YYYY-MM-DD')
    console.log('默认开课日期设置为本周一：', form.startDate)

    await loadCourseOptions()
    console.log('班级选项加载完成')

    // 如果传入了预选的班级ID，设置到表单中并获取班级名称
    if (preSelectedCourseIds && preSelectedCourseIds.length > 0) {
      form.courseIds = preSelectedCourseIds

      // 获取选中班级的名称
      selectedCourseNames.value = courseOptions.value
        .filter(course => preSelectedCourseIds.includes(course.id))
        .map(course => course.name)

      console.log('预选班级设置完成', form.courseIds, selectedCourseNames.value)
    } else {
      selectedCourseNames.value = []
    }
  } catch (error) {
    console.error('打开批量排课对话框失败', error)
  }
}

// 移除选中的班级
const handleRemoveCourse = (courseName: string) => {
  const courseIndex = selectedCourseNames.value.indexOf(courseName)
  if (courseIndex > -1) {
    selectedCourseNames.value.splice(courseIndex, 1)

    // 同时从 form.courseIds 中移除对应的 ID
    const course = courseOptions.value.find(c => c.name === courseName)
    if (course) {
      const idIndex = form.courseIds.indexOf(course.id)
      if (idIndex > -1) {
        form.courseIds.splice(idIndex, 1)
      }
    }
  }
}

// 加载班级选项
const loadCourseOptions = async () => {
  courseLoading.value = true
  try {
    const { data } = await listCourse({
      name: undefined,
      agentCode: undefined,
      mainTeacherId: undefined,
      institutionId: undefined,
      sort: [],
      current: 1,
      size: 1000
    })
    courseOptions.value = data?.list || []
  } catch (error) {
    console.error('加载班级列表失败', error)
    Message.error('加载班级列表失败')
  } finally {
    courseLoading.value = false
  }
}

// 提交表单
const handleSubmit = async () => {
  // 如果有预选班级但 form.courseIds 为空，验证失败
  if (selectedCourseNames.value.length > 0 && form.courseIds.length === 0) {
    Message.error('请至少选择一个班级')
    return false
  }

  const errors = await formRef.value?.formRef?.validate()
  if (errors) return false

  loading.value = true
  progress.show = true
  progress.current = 0
  progress.percent = 0

  try {
    const params = {
      courseIds: form.courseIds,
      startDate: dayjs(form.startDate).format('YYYY-MM-DD'),
      weekCount: form.weekCount,
      checkConflict: true // 后台默认检查冲突
    }

    // 模拟进度
    const progressInterval = setInterval(() => {
      if (progress.percent < 90) {
        progress.percent += 10
      }
    }, 300)

    const { data } = await batchScheduleCourse(params)

    clearInterval(progressInterval)
    progress.percent = 100

    // 设置结果
    Object.assign(result, data)

    // 显示结果
    if (data.failCount > 0) {
      // 有失败的情况，显示详细结果对话框
      visible.value = false
      resultVisible.value = true
    } else {
      // 全部成功
      Message.success(`批量排课成功，共创建 ${data.successCount} 个课程`)
      visible.value = false
      emit('save-success')
    }

    return true
  } catch (error: any) {
    console.error('批量排课失败', error)
    Message.error(error.message || '批量排课失败')
    return false
  } finally {
    loading.value = false
    progress.show = false
  }
}

// 关闭结果对话框
const handleResultClose = () => {
  resultVisible.value = false
  emit('save-success')
}

// 检查排课情况
const handleCheck = async () => {
  // 验证必填字段
  if (selectedCourseNames.value.length > 0 && form.courseIds.length === 0) {
    Message.error('请至少选择一个班级')
    return
  }

  if (!form.startDate) {
    Message.error('请选择开课日期')
    return
  }

  if (!form.weekCount || form.weekCount < 1) {
    Message.error('请输入有效的循环周数')
    return
  }

  try {
    loading.value = true

    // 调用检查接口
    const params = {
      courseIds: form.courseIds,
      startDate: dayjs(form.startDate).format('YYYY-MM-DD'),
      weekCount: form.weekCount
    }

    const { data } = await checkScheduleStatus(params)

    // 填充检查结果
    checkResult.totalLessons = data.totalLessons
    checkResult.scheduledCount = data.scheduledCount
    checkResult.unscheduledCount = data.unscheduledCount
    checkResult.lessons = data.lessons || []

    checkResultVisible.value = true
  } catch (error: any) {
    console.error('检查排课情况失败', error)
    Message.error(error.message || '检查失败')
  } finally {
    loading.value = false
  }
}

// 重置表单
const reset = () => {
  resetForm()
  selectedCourseNames.value = []
  progress.show = false
  progress.current = 0
  progress.total = 0
  progress.percent = 0
}

// 格式化时间
const formatDateTime = (time: string | Date) => {
  if (!time) return ''
  return dayjs(time).format('YYYY-MM-DD HH:mm:ss')
}

defineExpose({ open })
</script>

<style scoped lang="less">
:deep(.arco-alert) {
  .arco-alert-body {
    padding: 12px 16px;
  }

  .arco-alert-content {
    line-height: 1.6;
  }
}

.progress-container {
  margin-top: 20px;
  padding: 20px;
  background: linear-gradient(135deg, #f5f7fa 0%, #fafbfc 100%);
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.progress-content {
  .progress-header {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
    font-size: 15px;
    font-weight: 500;
    color: #1d2129;

    .progress-icon {
      display: inline-flex;
      align-items: center;
      margin-right: 8px;
      font-size: 18px;

      svg {
        animation: spin 1s linear infinite;
      }
    }

    .progress-text {
      flex: 1;
    }
  }

  .progress-info {
    margin-bottom: 12px;
    font-size: 14px;
    color: #4e5969;
    text-align: right;
  }
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
