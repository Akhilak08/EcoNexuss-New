import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { BrandMark } from './Brand';

export default function WorkspaceHeader({name='Workspace'}) {
  const navigate=useNavigate();
  return <header className="topbar"><div className="topbar-inner">
    <div className="brand"><BrandMark size={40}/><span>EcoNexus</span></div>
    <nav className="workspace-nav" aria-label="Workspace">
      <NavLink to="/dashboard">Dashboard</NavLink>
      <NavLink to="/textiles">Textile Reuse</NavLink>
    </nav>
    <div className="account"><span className="avatar" aria-hidden="true">{name[0].toUpperCase()}</span>
      <span className="account-name">{name}</span>
      <button className="button secondary exit" aria-label="Exit workspace" onClick={()=>navigate('/login')}><LogOut size={16}/><span>Exit workspace</span></button>
    </div>
  </div></header>;
}
