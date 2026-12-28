/** Detail page for one connector. Any id except pulse and github is a 404. */
import { notFound } from 'next/navigation';
import { ConnectorDetail } from '@/components/connectors/ConnectorDetail';
import { connectorOf } from '@/components/connectors/catalog';

type Props = { params: Promise<{ id: string }> };

export default async function ConnectorPage({ params }: Props) {
  const item = connectorOf((await params).id);
  if (!item) notFound();
  return <ConnectorDetail item={item} />;
}
