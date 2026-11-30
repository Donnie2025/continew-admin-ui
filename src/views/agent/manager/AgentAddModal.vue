<template>
  <a-modal
    v-model:visible="visible"
    :title="title"
    :mask-closable="false"
    :esc-to-close="false"
    :width="width >= 600 ? 600 : '100%'"
    draggable
    @before-ok="save"
    @close="reset"
  >
    <GiForm ref="formRef" v-model="form" :columns="columns" />
  </a-modal>
</template>

<script setup lang="ts">
import { Message } from '@arco-design/web-vue'
import { useWindowSize } from '@vueuse/core'
import { getAgent, createAgent, updateAgent } from '@/apis/agent/manager'
import { type ColumnItem, GiForm } from '@/components/GiForm'
import { useResetReactive } from '@/hooks'

const emit = defineEmits<{
  (e: 'save-success'): void
}>()

const { width } = useWindowSize()

const dataId = ref('')
const visible = ref(false)
const isUpdate = computed(() => !!dataId.value)
const title = computed(() => (isUpdate.value ? '修改代理商' : '新增代理商'))
const formRef = ref<InstanceType<typeof GiForm>>()

const [form, resetForm] = useResetReactive({
  code: '',
  name: '',
  alias: '',
  inviteCode: '',
  status: 1,
  remark: ''
})

const columns: ColumnItem[] = reactive([
  {
    label: '机构编码',
    field: 'code',
    type: 'input',
    span: 24,
    required: true,
    props: computed(() => ({
      placeholder: '请输入机构编码（唯一标识）',
      maxLength: 50,
      disabled: isUpdate.value // 编辑时禁用编码字段
    }))
  },
  {
    label: '机构名称',
    field: 'name',
    type: 'input',
    span: 24,
    required: true,
    props: {
      placeholder: '请输入机构名称',
      maxLength: 100
    }
  },
  {
    label: '别名',
    field: 'alias',
    type: 'input',
    span: 24,
    required: false,
    props: {
      placeholder: '留空则自动使用机构名称',
      maxLength: 50,
      allowClear: true
    }
  },
  {
    label: '邀请码',
    field: 'inviteCode',
    type: 'input',
    span: 24,
    props: {
      placeholder: '请输入邀请码（可选）',
      maxLength: 50,
      allowClear: true
    }
  },
  {
    label: '备注',
    field: 'remark',
    type: 'textarea',
    span: 24,
    props: {
      placeholder: '请输入备注信息',
      maxLength: 500,
      showWordLimit: true,
      autoSize: { minRows: 2, maxRows: 4 },
      allowClear: true
    }
  }
])

const reset = () => {
  formRef.value?.formRef?.resetFields()
  resetForm()
}

const save = async () => {
  try {
    const isInvalid = await formRef.value?.formRef?.validate()
    if (isInvalid) return false

    // 如果别名为空，则自动使用机构名称
    if (!form.alias || form.alias.trim() === '') {
      form.alias = form.name
    }

    if (isUpdate.value) {
      await updateAgent(form, dataId.value)
      Message.success('修改成功')
    } else {
      await createAgent(form)
      Message.success('新增成功')
    }
    emit('save-success')
    return true
  } catch (error) {
    return false
  }
}

const onAdd = () => {
  reset()
  dataId.value = ''
  form.status = 1 // 默认启用
  visible.value = true
}

const onUpdate = async (id: string) => {
  reset()
  dataId.value = id
  const { data } = await getAgent(id)
  Object.assign(form, {
    code: data.code,
    name: data.name,
    alias: data.alias,
    inviteCode: data.inviteCode || '',
    status: data.status,
    remark: data.remark || ''
  })
  visible.value = true
}

defineExpose({ onAdd, onUpdate })
</script>

<style scoped lang="scss"></style>
