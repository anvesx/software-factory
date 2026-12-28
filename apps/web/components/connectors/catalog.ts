/** Static product text for the two connectors this factory has. */
export type ConnectorId = 'pulse' | 'github';

export type Connector = {
  id: ConnectorId;
  name: string;
  by: string;
  about: string;
  icon?: string;
  reads: string[];
  writes: string[];
};

export const connectors: Connector[] = [
  {
    id: 'pulse',
    name: 'Pulse',
    by: 'your admin',
    about:
      'Your Pulse board. A card assigned to you starts a run, and the factory reports back on the card.',
    reads: ['Projects', 'People', 'Cards assigned to you'],
    writes: ['Card status', 'Comments', 'Attachments'],
  },
  {
    id: 'github',
    name: 'GitHub',
    by: 'your admin',
    about: 'Your repositories. The factory pushes branches and opens pull requests for each run.',
    icon: 'github',
    reads: ['Repository metadata', 'Check runs', 'Commit statuses'],
    writes: ['Code', 'Workflow files', 'Pull requests'],
  },
];

export function connectorOf(id: string) {
  return connectors.find((connector) => connector.id === id);
}
