import React, { useState } from 'react';
import { User, Users, Zap, Crown, UserMinus, Database, Search } from 'lucide-react';
import { SectionTitle } from '../../shared/components/SectionTitle';
import { CATEGORIES } from './data/solupersData';
import { useTeam } from '../../context/teamState';
import { DirectoryCard } from './DirectoryCard';

const LEAD_ROLE_SEQUENCE = [
  ['president'],
  ['technical lead'],
  ['command lead', 'operational lead'],
  ['documentation lead', 'doccumentation lead'],
  ['event lead'],
  ['research lead', 'project & research lead'],
  ['legal lead', 'leagal lead'],
  ['accountability lead', 'accontibility lead'],
  ['finance lead'],
  ['media lead'],
];

function getLeadRoleRank(role) {
  const normalized = String(role || '').trim().toLowerCase();
  if (!normalized) return LEAD_ROLE_SEQUENCE.length;

  for (let i = 0; i < LEAD_ROLE_SEQUENCE.length; i += 1) {
    if (LEAD_ROLE_SEQUENCE[i].some((alias) => normalized === alias || normalized.includes(alias))) {
      return i;
    }
  }

  return LEAD_ROLE_SEQUENCE.length;
}

export const TeamPage = ({ theme, onSoluperClick }) => {
  const { profiles } = useTeam();
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSubPage, setActiveSubPage] = useState("Lead");

  const filteredSolupers = profiles.filter(soluper => {
    const matchesCategory = activeCategory === "All" || soluper.category === activeCategory;
    const matchesSearch = soluper.name.toLowerCase().includes(searchQuery.toLowerCase()) || soluper.role.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const chiefLeads = filteredSolupers.filter(s => s.status === 'Active' && s.roleGroup === 'Chief Lead');
  const leads = filteredSolupers
    .filter(s => s.status === 'Active' && s.roleGroup === 'Lead')
    .sort((a, b) => {
      const rankDiff = getLeadRoleRank(a.role) - getLeadRoleRank(b.role);
      if (rankDiff !== 0) return rankDiff;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  const juniors = filteredSolupers.filter(s => s.status === 'Active' && s.roleGroup === 'Jr.');
  const members = filteredSolupers.filter(
    s => s.status === 'Active' && (s.roleGroup === 'Member' || !s.roleGroup),
  );
  const pastSolupers = filteredSolupers.filter(s => s.status === 'Past');

  return (
    <section className="px-6 pb-24 min-h-screen pt-24 bg-transparent relative z-10">
      <div className="max-w-7xl mx-auto">
        <SectionTitle theme={theme} title="The Syndicate" subtitle="Meet the minds behind the machine." />

        {/* Sub-Page Navigation Buttons */}
        <div className="flex flex-wrap justify-center gap-4 mb-16 -mt-8 relative z-20">
          {[
            { id: "Member", label: "Members", icon: User },
            { id: "Jr.", label: "Jr. Solupers", icon: Users },
            { id: "Lead", label: "Lead Solupers", icon: Zap },
            { id: "Chief Lead", label: "Chief Lead Solupers", icon: Crown },
            { id: "Past", label: "Past Solupers", icon: UserMinus }
          ].map(page => {
            const Icon = page.icon;
            const isActive = activeSubPage === page.id;

            let btnStyle = "px-6 py-2.5 rounded-full border text-xs font-bold uppercase tracking-wider transition-all duration-300 shadow-sm flex items-center gap-2 hover:scale-105 active:scale-95 ";
            if (theme === 'bot') {
              btnStyle += "rounded-none font-mono " + (isActive ? "border-green-500 bg-green-900/30 text-green-400 shadow-[0_0_15px_rgba(34,197,94,0.3)]" : "border-green-900 text-green-700 bg-black hover:border-green-500");
            } else {
              if (isActive) {
                btnStyle += "bg-amber-600 border-amber-600 text-white shadow-lg shadow-amber-500/25";
              } else {
                btnStyle += (theme === 'light' ? "bg-white border-slate-200 text-slate-700 hover:border-amber-400 hover:text-amber-600" : "bg-slate-900 border-slate-800 text-slate-300 hover:border-amber-500/50 hover:text-amber-400");
              }
            }

            return (
              <button
                key={page.id}
                onClick={() => setActiveSubPage(page.id)}
                className={btnStyle}
              >
                <Icon className="w-4 h-4" />
                {page.label}
              </button>
            );
          })}
        </div>

        <div className={`p-6 md:p-8 backdrop-blur-md ${theme === 'bot' ? 'bg-black/90 border border-green-900 rounded-none' : (theme === 'light' ? 'bg-white/90 rounded-3xl border border-slate-200 shadow-sm' : 'bg-slate-900/90 rounded-3xl border border-slate-800')}`}>
          <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-6">
            <h3 className={`text-2xl font-bold flex items-center gap-2 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>
              <Database className={`w-6 h-6 ${theme === 'bot' ? 'text-green-500' : 'text-amber-400'}`} />
              {activeSubPage === "Chief Lead" && "Chief Lead Solupers"}
              {activeSubPage === "Lead" && "Lead Solupers"}
              {activeSubPage === "Jr." && "Jr. Solupers"}
              {activeSubPage === "Member" && "Members"}
              {activeSubPage === "Past" && "Past Solupers"}
            </h3>
            <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
              <div className="relative group">
                <Search className={`absolute left-3 top-2.5 h-4 w-4 ${theme === 'bot' ? 'text-green-700' : 'text-slate-500 group-focus-within:text-amber-400'}`} />
                <input type="text" placeholder="Search..." className={`border text-sm pl-10 pr-4 py-2 w-full focus:outline-none transition-colors bg-transparent ${theme === 'bot' ? 'border-green-800 text-green-400 rounded-none focus:border-green-500 font-mono' : (theme === 'light' ? 'border-slate-200 text-slate-900 rounded-xl focus:border-amber-500' : 'border-slate-800 text-white rounded-xl focus:border-amber-500')}`} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              </div>
              <select className={`border text-sm px-4 py-2 focus:outline-none bg-transparent ${theme === 'bot' ? 'border-green-800 text-green-400 rounded-none focus:border-green-500 font-mono' : (theme === 'light' ? 'border-slate-200 text-slate-900 rounded-xl focus:border-amber-500' : 'border-slate-800 text-white rounded-xl focus:border-amber-500')}`} value={activeCategory} onChange={(e) => setActiveCategory(e.target.value)}>
                {CATEGORIES.map(c => <option key={c} value={c} className="text-slate-900">{c}</option>)}
              </select>
            </div>
          </div>

          <div className="animate-fade-in">
            {activeSubPage === "Chief Lead" && (
              chiefLeads.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto justify-center">
                  {chiefLeads.map(soluper => <DirectoryCard key={soluper.id} soluper={soluper} theme={theme} onClick={() => onSoluperClick(soluper)} />)}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">No Chief Lead Solupers match the criteria.</div>
              )
            )}

            {activeSubPage === "Lead" && (
              leads.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                  {leads.map(soluper => <DirectoryCard key={soluper.id} soluper={soluper} theme={theme} onClick={() => onSoluperClick(soluper)} />)}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">No Lead Solupers match the criteria.</div>
              )
            )}

            {activeSubPage === "Jr." && (
              juniors.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {juniors.map(soluper => <DirectoryCard key={soluper.id} soluper={soluper} theme={theme} onClick={() => onSoluperClick(soluper)} />)}
                </div>
              ) : (
                /* Empty state as requested for Jr. Solupers: "Hide this section if it has no members. okey align then properly as the screen have to fill properly" */
                <div className="text-center py-20">
                  <Users className={`w-16 h-16 mx-auto mb-4 opacity-40 ${theme === 'bot' ? 'text-green-800' : 'text-slate-500'}`} />
                  <h4 className={`text-xl font-bold mb-2 ${theme === 'bot' ? 'text-green-500 font-mono' : (theme === 'light' ? 'text-slate-800' : 'text-white')}`}>No Active Junior Solupers</h4>
                  <p className={`text-sm ${theme === 'bot' ? 'text-green-800 font-mono' : 'text-slate-500'}`}>Currently, there are no Junior Solupers in active rotation.</p>
                </div>
              )
            )}

            {activeSubPage === "Member" && (
              members.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                  {members.map(soluper => <DirectoryCard key={soluper.id} soluper={soluper} theme={theme} onClick={() => onSoluperClick(soluper)} />)}
                </div>
              ) : (
                <div className="text-center py-20">
                  <User className={`w-16 h-16 mx-auto mb-4 opacity-40 ${theme === 'bot' ? 'text-green-800' : 'text-slate-500'}`} />
                  <h4 className={`text-xl font-bold mb-2 ${theme === 'bot' ? 'text-green-500 font-mono' : (theme === 'light' ? 'text-slate-800' : 'text-white')}`}>No Members Listed Yet</h4>
                  <p className={`text-sm ${theme === 'bot' ? 'text-green-800 font-mono' : 'text-slate-500'}`}>Members can select &ldquo;Member&rdquo; in their profile to appear here.</p>
                </div>
              )
            )}

            {activeSubPage === "Past" && (
              pastSolupers.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                  {pastSolupers.map(soluper => <DirectoryCard key={soluper.id} soluper={soluper} theme={theme} onClick={() => onSoluperClick(soluper)} />)}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">No past Solupers match the criteria.</div>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
