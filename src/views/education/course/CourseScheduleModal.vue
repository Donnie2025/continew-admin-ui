<template>
  <a-modal
    v-model:visible="visible"
    :title="`班级【${courseName}】- 固定课时间管理`"
    width="1000px"
    :mask-closable="false"
    :esc-to-close="false"
    unmount-on-close
    :footer="false"
    @cancel="handleCancel"
  >
    <div class="schedule-modal-container">
      <!-- 工具栏 -->
      <div class="toolbar">
        <div class="toolbar-left">
          <span style="color: var(--color-text-3); font-size: 13px;">
            设置班级每周的固定上课时间
          </span>
        </div>
        <a-button type="primary" @click="onAddSchedule">
          <template #icon><icon-plus /></template>
          新增固定时间
        </a-button>
      </div>

      <!-- 固定时间列表 -->
      <a-spin :loading="loading" style="width: 100%">
        <div class="schedule-table">
          <div class="table-header">
            <div class="table-cell weekday-cell">星期</div>
            <div class="table-cell time-cell">上课时间</div>
            <div class="table-cell duration-cell">时长</div>
            <div class="table-cell teacher-cell">授课教师</div>
            <div class="table-cell record-cell">录课</div>
            <div class="table-cell stage-cell">台上人数</div>
            <div class="table-cell remark-cell">备注</div>
            <div class="table-cell action-cell">操作</div>
          </div>
          <div class="table-body">
            <div
              v-for="schedule in schedules"
              :key="schedule.id"
              class="table-row"
            >
              <div class="table-cell weekday-cell">
                <a-tag :color="getWeekDayColor(schedule.weekDay)">
                  {{ getWeekDayLabel(schedule.weekDay) }}
                </a-tag>
              </div>
              <div class="table-cell time-cell">{{ formatTime(schedule.startTime) }}</div>
              <div class="table-cell duration-cell">{{ schedule.durationMinutes }} 分钟</div>
              <div class="table-cell teacher-cell">{{ schedule.teacherName }}</div>
              <div class="table-cell record-cell">
                <a-tag :color="schedule.enableRecording === 1 ? 'green' : 'gray'">
                  {{ schedule.enableRecording === 1 ? '是' : '否' }}
                </a-tag>
              </div>
              <div class="table-cell stage-cell">{{ schedule.onStage || '-' }}</div>
              <div class="table-cell remark-cell" :title="schedule.remark">
                {{ schedule.remark || '-' }}
              </div>
              <div class="table-cell action-cell">
                <a-space>
                  <a-link @click="onEditSchedule(schedule)">编辑</a-link>
                  <a-popconfirm
                    content="确定要删除该固定时间吗？"
                    @ok="handleDeleteSchedule(schedule.id)"
                  >
                    <a-link status="danger">删除</a-link>
                  </a-popconfirm>
                </a-space>
              </div>
            </div>
            <a-empty v-if="schedules.length === 0" style="margin-top: 40px">
              <template #description>暂无固定时间数据</template>
            </a-empty>
          </div>
        </div>
      </a-spin>
    </div>

    <!-- 新增/编辑固定时间弹窗 -->
    <a-modal
      v-model:visible="formVisible"
      :title="isEdit ? '编辑固定时间' : '新增固定时间'"
      width="500px"
      :mask-closable="false"
      @before-ok="handleSaveSchedule"
      @cancel="handleCancelForm"
    >
      <a-form :model="scheduleForm" ref="scheduleFormRef" layout="vertical">
        <a-form-item
          label="星期几"
          field="weekDay"
          :rules="[{ required: true, message: '请选择星期几' }]"
        >
          <a-select v-model="scheduleForm.weekDay" placeholder="请选择星期几">
            <a-option :value="1">周一</a-option>
            <a-option :value="2">周二</a-option>
            <a-option :value="3">周三</a-option>
            <a-option :value="4">周四</a-option>
            <a-option :value="5">周五</a-option>
            <a-option :value="6">周六</a-option>
            <a-option :value="7">周日</a-option>
          </a-select>
        </a-form-item>

        <a-form-item
          label="上课时间"
          field="startTime"
          :rules="[{ required: true, message: '请选择上课时间' }]"
        >
          <a-time-picker
            v-model="scheduleForm.startTime"
            format="HH:mm"
            placeholder="请选择上课时间"
            style="width: 100%"
            :step="{ minute: 5 }"
          />
        </a-form-item>

        <a-form-item
          label="课程时长（分钟）"
          field="durationMinutes"
          :rules="[{ required: true, message: '请输入课程时长' }]"
        >
          <a-input-number
            v-model="scheduleForm.durationMinutes"
            placeholder="请输入课程时长"
            :min="1"
            :max="720"
            style="width: 100%"
          />
        </a-form-item>

        <a-form-item
          label="授课教师"
          field="teacherId"
          :rules="[{ required: true, message: '请选择授课教师' }]"
        >
          <a-select
            v-model="scheduleForm.teacherId"
            placeholder="请选择授课教师"
            allow-search
            :loading="teacherLoading"
          >
            <a-option
              v-for="teacher in teacherOptions"
              :key="teacher.teacherId"
              :value="teacher.teacherId"
            >
              {{ teacher.teacherName }}
            </a-option>
          </a-select>
        </a-form-item>

        <a-form-item label="是否录课" field="enableRecording">
          <a-switch
            v-model="scheduleForm.enableRecording"
            :checked-value="1"
            :unchecked-value="0"
          >
            <template #checked>是</template>
            <template #unchecked>否</template>
          </a-switch>
        </a-form-item>

        <a-form-item label="台上人数（可选）">
          <a-input-number
            v-model="scheduleForm.onStage"
            placeholder="请输入台上人数"
            :min="1"
            :max="50"
            style="width: 100%"
          />
        </a-form-item>

        <a-form-item label="备注说明（可选）">
          <a-textarea
            v-model="scheduleForm.remark"
            placeholder="请输入备注说明"
            :max-length="500"
            show-word-limit
            :auto-size="{ minRows: 2, maxRows: 4 }"
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </a-modal>
</template>

<script setup lang="ts">
import { Message } from '@arco-design/web-vue'
import { IconPlus } from '@arco-design/web-vue/es/icon'
import {
  listCourseSchedules,
  createCourseSchedule,
  updateCourseSchedule,
  deleteCourseSchedule,
  listCourseTeachers,
  type CourseScheduleResp,
  type CourseScheduleReq,
  type CourseTeacherResp
} from '@/apis/education/course'

const visible = ref(false)
const loading = ref(false)
const formVisible = ref(false)
const teacherLoading = ref(false)
const courseId = ref('')
const courseName = ref('')
const isEdit = ref(false)
const editingScheduleId = ref('')

const schedules = ref<CourseScheduleResp[]>([])
const teacherOptions = ref<CourseTeacherResp[]>([])
const scheduleFormRef = ref()

const emit = defineEmits<{
  saveSuccess: []
}>()

// 固定时间表单
const scheduleForm = ref<CourseScheduleReq>({
  courseId: '',
  teacherId: '',
  weekDay: 1,
  startTime: '19:00',
  durationMinutes: 60,
  enableRecording: 0,
  onStage: undefined,
  remark: ''
})

// 星期几标签
const getWeekDayLabel = (weekDay: number) => {
  const labels = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日']
  return labels[weekDay] || '-'
}

// 星期几颜色
const getWeekDayColor = (weekDay: number) => {
  const colors = ['', 'blue', 'green', 'orange', 'purple', 'cyan', 'magenta', 'red']
  return colors[weekDay] || 'gray'
}

// 格式化时间为 HH:mm 格式
const formatTime = (time: string) => {
  if (!time) return '-'
  // 如果是 HH:mm:ss 格式，截取前 5 位
  if (time.length >= 5) {
    return time.substring(0, 5)
  }
  return time
}

// 打开弹窗
const onOpen = async (id: string, name: string) => {
  courseId.value = id
  courseName.value = name
  visible.value = true

  // 加载教师列表
  await loadTeachers()
  // 加载固定时间列表
  await loadSchedules()
}

// 加载教师列表
const loadTeachers = async () => {
  teacherLoading.value = true
  try {
    const { data } = await listCourseTeachers(courseId.value)
    teacherOptions.value = Array.isArray(data) ? data : []
  } catch (error) {
    console.error('加载教师列表失败:', error)
    teacherOptions.value = []
  } finally {
    teacherLoading.value = false
  }
}

// 加载固定时间列表
const loadSchedules = async () => {
  loading.value = true
  try {
    const { data } = await listCourseSchedules(courseId.value)
    schedules.value = Array.isArray(data) ? data : []
  } catch (error) {
    console.error('加载固定时间列表失败:', error)
    schedules.value = []
  } finally {
    loading.value = false
  }
}

// 新增固定时间
const onAddSchedule = () => {
  isEdit.value = false
  editingScheduleId.value = ''

  scheduleForm.value = {
    courseId: courseId.value,
    teacherId: teacherOptions.value.length > 0 ? teacherOptions.value[0].teacherId : '',
    weekDay: 1,
    startTime: '19:00',
    durationMinutes: 25,
    enableRecording: 0,
    onStage: 6,
    remark: ''
  }

  formVisible.value = true
}

// 编辑固定时间
const onEditSchedule = (schedule: CourseScheduleResp) => {
  isEdit.value = true
  editingScheduleId.value = schedule.id

  scheduleForm.value = {
    courseId: courseId.value,
    teacherId: schedule.teacherId,
    weekDay: schedule.weekDay,
    startTime: formatTime(schedule.startTime), // 格式化为 HH:mm
    durationMinutes: schedule.durationMinutes,
    enableRecording: schedule.enableRecording,
    onStage: schedule.onStage,
    remark: schedule.remark
  }

  formVisible.value = true
}

// 保存固定时间
const handleSaveSchedule = async () => {
  try {
    // 表单验证
    await scheduleFormRef.value?.validate()

    // 准备提交数据，将 HH:mm 格式转换为 HH:mm:ss 格式
    const submitData = {
      ...scheduleForm.value,
      startTime: scheduleForm.value.startTime && scheduleForm.value.startTime.length === 5
        ? `${scheduleForm.value.startTime}:00`  // 补充秒数
        : scheduleForm.value.startTime
    }

    if (isEdit.value) {
      // 编辑
      await updateCourseSchedule(editingScheduleId.value, submitData)
      Message.success('修改成功')
    } else {
      // 新增
      await createCourseSchedule(submitData)
      Message.success('新增成功')
    }

    formVisible.value = false
    await loadSchedules()
    emit('saveSuccess')
    return true
  } catch (error: any) {
    console.error('保存固定时间失败:', error)
    if (error?.message && !error?.name?.includes('Validate')) {
      Message.error(error.message || '保存失败')
    }
    return false
  }
}

// 取消表单
const handleCancelForm = () => {
  formVisible.value = false
  scheduleFormRef.value?.resetFields()
}

// 删除固定时间
const handleDeleteSchedule = async (scheduleId: string) => {
  try {
    await deleteCourseSchedule(scheduleId)
    Message.success('删除成功')
    await loadSchedules()
    emit('saveSuccess')
  } catch (error) {
    console.error('删除固定时间失败:', error)
  }
}

// 关闭弹窗
const handleCancel = () => {
  visible.value = false
  courseId.value = ''
  courseName.value = ''
  schedules.value = []
}

defineExpose({
  onOpen
})
</script>

<style scoped lang="scss">
.schedule-modal-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 400px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
}

.toolbar-left {
  display: flex;
  gap: 12px;
  align-items: center;
}

.schedule-table {
  flex: 1;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-border-2);
  border-radius: 4px;
  overflow: hidden;
}

.table-header {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background-color: var(--color-fill-2);
  border-bottom: 1px solid var(--color-border-2);
  font-weight: 500;
  font-size: 14px;
}

.table-body {
  flex: 1;
  overflow-y: auto;
  max-height: 400px;
}

.table-row {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid var(--color-border-1);
  transition: background-color 0.2s;

  &:hover {
    background-color: var(--color-fill-1);
  }

  &:last-child {
    border-bottom: none;
  }
}

.table-cell {
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.weekday-cell {
  width: 80px;
  flex-shrink: 0;
  text-align: center;
}

.time-cell {
  width: 100px;
  flex-shrink: 0;
  text-align: center;
}

.duration-cell {
  width: 100px;
  flex-shrink: 0;
  text-align: center;
}

.teacher-cell {
  width: 100px;
  flex-shrink: 0;
  text-align: center;
}

.record-cell {
  width: 80px;
  flex-shrink: 0;
  text-align: center;
}

.stage-cell {
  width: 100px;
  flex-shrink: 0;
  text-align: center;
}

.remark-cell {
  flex: 1;
  min-width: 150px;
  text-align: left;
  padding-left: 12px;
}

.action-cell {
  width: 120px;
  flex-shrink: 0;
  text-align: right;
}
</style>
