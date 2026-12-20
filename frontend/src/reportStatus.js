export const statuses = [
  {name:'Pending',color:'#F59E0B'},
  {name:'In Progress',color:'#2563EB'},
  {name:'Resolved',color:'#16A34A'},
  {name:'Rejected',color:'#DC2626'}
];

export const statusGroup = status => ['Assigned','In Progress'].includes(status) ? 'In Progress'
  : status === 'Resolved' || status === 'Rejected' ? status : 'Pending';
