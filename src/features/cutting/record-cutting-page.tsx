import { messages } from '@/shared/messages'
import { cuttingRecorders } from '@/shared/product-models/model-roles'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { CuttingForm } from './cutting-form'
import { OrderChoice } from './order-choice'

const texts = messages.cutting

export function RecordCuttingPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="cutting"
      page={{ to: '/cutting' }}
      listPage={{ to: '/products' }}
      listTitle={messages.product.title}
      roles={cuttingRecorders}
    >
      {(draftId) => (
        <>
          <OrderChoice />
          <CuttingForm draftId={draftId} />
        </>
      )}
    </NewRecordPage>
  )
}
