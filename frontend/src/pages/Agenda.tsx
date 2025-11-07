
import React, { useState, useMemo, FC, useEffect } from 'react';
import { AgendaEvent } from '../types';
import { Card, CardContent } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { cn } from '../lib/utils';
import { Skeleton } from '../components/ui/Skeleton';
import ContentWrapper from '../components/layout/ContentWrapper';
import api from '../lib/api';

// --- Date Utils (native, no external library) ---
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const getMonthName = (date: Date, locale = 'pt-BR') => capitalize(date.toLocaleString(locale, { month: 'long' }));
const getYear = (date: Date) => date.getFullYear();
const getDaysInMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
const getFirstDayOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();
// Fix: Corrected a typo in the date comparison logic where `d2.areDatesOnSameDay` was used instead of `d2.getDate()`.
const areDatesOnSameDay = (d1: Date, d2: Date) => d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();

// --- Event Type Styling ---
const getEventTypeClasses = (type: AgendaEvent['type']) => {
    switch (type) {
        case 'Audiência': return 'bg-red-100 text-red-800 border-red-300 dark:bg-red-900/50 dark:text-red-200 dark:border-red-700';
        case 'Prazo': return 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/50 dark:text-yellow-200 dark:border-yellow-700';
        case 'Reunião': return 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/50 dark:text-blue-200 dark:border-blue-700';
        case 'Pessoal': return 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/50 dark:text-green-200 dark:border-green-700';
        default: return 'bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600';
    }
};

// --- Add/Edit Event Modal Component ---
const AddEventModal: FC<{ isOpen: boolean, onClose: () => void }> = ({ isOpen, onClose }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg">
                <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
                    <h3 className="text-lg font-medium dark:text-gray-200">Adicionar Compromisso</h3>
                    <Button variant="ghost" size="sm" className="p-1 h-auto" onClick={onClose}><Icons.XCircle className="w-5 h-5"/></Button>
                </div>
                <div className="p-4 space-y-4">
                     <div>
                        <label className="text-sm font-medium dark:text-gray-300">Título</label>
                        <input type="text" className="w-full mt-1 border border-gray-300 rounded-md px-3 py-2 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200" />
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm font-medium dark:text-gray-300">Início</label>
                            <input type="datetime-local" className="w-full mt-1 border border-gray-300 rounded-md px-3 py-2 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200" />
                        </div>
                        <div>
                            <label className="text-sm font-medium dark:text-gray-300">Fim</label>
                            <input type="datetime-local" className="w-full mt-1 border border-gray-300 rounded-md px-3 py-2 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200" />
                        </div>
                    </div>
                     <div>
                        <label className="text-sm font-medium dark:text-gray-300">Tipo</label>
                        <select className="w-full mt-1 border border-gray-300 rounded-md px-3 py-2 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200">
                            <option>Reunião</option>
                            <option>Audiência</option>
                            <option>Prazo</option>
                            <option>Pessoal</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-sm font-medium dark:text-gray-300">Descrição</label>
                        <textarea rows={3} className="w-full mt-1 border border-gray-300 rounded-md px-3 py-2 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200"></textarea>
                    </div>
                </div>
                <div className="p-4 border-t dark:border-gray-700 flex justify-end space-x-2">
                    <Button variant="secondary" onClick={onClose}>Cancelar</Button>
                    <Button variant="primary">Salvar</Button>
                </div>
            </div>
        </div>
    );
};

// --- Month View Component ---
const MonthView: FC<{ date: Date; events: AgendaEvent[] }> = ({ date, events }) => {
    const daysInMonth = getDaysInMonth(date);
    const firstDay = getFirstDayOfMonth(date);
    const today = new Date();
    
    const calendarDays = useMemo(() => {
        const days = [];
        for (let i = 0; i < firstDay; i++) days.push(<div key={`empty-${i}`} className="border-r border-b dark:border-gray-700"></div>);
        
        for (let day = 1; day <= daysInMonth; day++) {
            const currentDate = new Date(date.getFullYear(), date.getMonth(), day);
            const isToday = areDatesOnSameDay(currentDate, today);
            const dayEvents = events.filter(e => areDatesOnSameDay(new Date(e.start), currentDate)).sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
            
            days.push(
                <div key={day} className="border-r border-b dark:border-gray-700 p-2 min-h-[120px] flex flex-col">
                    <span className={cn("font-medium mb-2", isToday ? "bg-brand-blue text-white rounded-full w-7 h-7 flex items-center justify-center" : "text-gray-600 dark:text-gray-300")}>
                        {day}
                    </span>
                    <div className="space-y-1 overflow-y-auto">
                        {dayEvents.map(event => (
                            <div key={event.id} className={cn("text-xs p-1 rounded border", getEventTypeClasses(event.type))}>
                                <p className="font-semibold truncate">{event.title}</p>
                            </div>
                        ))}
                    </div>
                </div>
            );
        }
        return days;
    }, [date, events]);

    const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

    return (
        <div>
            <div className="grid grid-cols-7 text-center font-semibold text-sm text-gray-700 dark:text-gray-300 border-t border-l dark:border-gray-700">
                {weekDays.map(day => <div key={day} className="p-2 border-r border-b dark:border-gray-700">{day}</div>)}
            </div>
            <div className="grid grid-cols-7 border-l dark:border-gray-700">
                {calendarDays}
            </div>
        </div>
    );
};

// --- Week View Component ---
// Note: A proper week/day view with timed blocks is complex. This is a simplified list-based version.
const DayOrWeekView: FC<{ date: Date; events: AgendaEvent[], days: number }> = ({ date, events, days }) => {
    const today = new Date();
    const weekDays = Array.from({ length: days }).map((_, i) => {
        const d = new Date(date);
        if (days > 1) { // Week view starts from Sunday
            d.setDate(date.getDate() - date.getDay() + i);
        }
        return d;
    });

    return (
        <div className={cn("grid", days === 7 ? "grid-cols-7" : "grid-cols-1")}>
            {weekDays.map((day, index) => {
                 const dayEvents = events
                    .filter(e => areDatesOnSameDay(new Date(e.start), day))
                    .sort((a,b) => new Date(a.start).getTime() - new Date(b.start).getTime());
                return (
                    <div key={index} className={cn("border-b dark:border-gray-700", days === 7 && "border-r dark:border-gray-700")}>
                        <div className="text-center p-2 border-b dark:border-gray-700">
                            <p className="text-sm text-gray-500 dark:text-gray-400">{day.toLocaleDateString('pt-BR', { weekday: 'short' })}</p>
                            <p className={cn("text-2xl font-light", areDatesOnSameDay(day, today) && "text-brand-blue")}>{day.getDate()}</p>
                        </div>
                        <div className="p-2 space-y-2 min-h-[400px]">
                            {dayEvents.length > 0 ? dayEvents.map(event => (
                                <div key={event.id} className={cn("p-2 rounded border-l-4", getEventTypeClasses(event.type))}>
                                    <p className="font-semibold text-sm">{event.title}</p>
                                    <p className="text-xs text-gray-600 dark:text-gray-400">
                                        {new Date(event.start).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} - {new Date(event.end).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                    {event.relatedCase && <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center"><Icons.Case className="w-3 h-3 mr-1"/> {event.relatedCase}</p>}
                                </div>
                            )) : <p className="text-sm text-gray-400 dark:text-gray-500 text-center pt-10">Sem eventos</p>}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

const CalendarSkeleton = () => (
    <Card>
        <CardContent className="p-0">
             <div className="grid grid-cols-7">
                {Array.from({ length: 7 }).map((_, i) => (
                    <div key={i} className="p-2 border-r border-b dark:border-gray-700 text-center"><Skeleton className="h-6 w-10 mx-auto" /></div>
                ))}
            </div>
            <div className="grid grid-cols-7">
                {Array.from({ length: 35 }).map((_, i) => (
                    <div key={i} className="border-r border-b dark:border-gray-700 p-2 min-h-[120px]">
                        <Skeleton className="h-4 w-6 mb-2" />
                        <Skeleton className="h-3 w-full mb-1" />
                        <Skeleton className="h-3 w-2/3" />
                    </div>
                ))}
            </div>
        </CardContent>
    </Card>
);

// --- Main Agenda Page Component ---
const Agenda: React.FC = () => {
    const [events, setEvents] = useState<AgendaEvent[]>([]);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [view, setView] = useState<'month' | 'week' | 'day'>('month');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        const fetchEvents = async () => {
            setLoading(true);
            try {
                const response = await api.get<AgendaEvent[]>('/agenda-events');
                if (!active) {
                    return;
                }
                setEvents(response.data);
                setError(null);
            } catch (err) {
                if (!active) {
                    return;
                }
                console.error('Failed to fetch agenda events', err);
                setError('Não foi possível carregar os eventos da agenda.');
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchEvents();
        return () => {
            active = false;
        };
    }, []);

    const handlePrev = () => {
        const d = new Date(currentDate);
        if (view === 'month') d.setMonth(d.getMonth() - 1);
        else if (view === 'week') d.setDate(d.getDate() - 7);
        else d.setDate(d.getDate() - 1);
        setCurrentDate(d);
    };

    const handleNext = () => {
        const d = new Date(currentDate);
        if (view === 'month') d.setMonth(d.getMonth() + 1);
        else if (view === 'week') d.setDate(d.getDate() + 7);
        else d.setDate(d.getDate() + 1);
        setCurrentDate(d);
    };

    const handleToday = () => {
        setCurrentDate(new Date());
    };
    
    const renderCurrentDateHeader = () => {
        if (view === 'month') {
            return `${getMonthName(currentDate)} ${getYear(currentDate)}`;
        }
        if (view === 'week') {
            const startOfWeek = new Date(currentDate);
            startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
            const endOfWeek = new Date(startOfWeek);
            endOfWeek.setDate(startOfWeek.getDate() + 6);
            return `${startOfWeek.toLocaleDateString('pt-BR')} - ${endOfWeek.toLocaleDateString('pt-BR')}`;
        }
        return currentDate.toLocaleDateString('pt-BR', { dateStyle: 'full' });
    }

    const renderCalendar = () => {
        if (loading) return <CalendarSkeleton />;

        if (error) {
            return (
                <Card>
                    <CardContent className="p-3 text-center text-sm text-red-500">
                        {error}
                    </CardContent>
                </Card>
            );
        }

        switch(view) {
            case 'month': return <MonthView date={currentDate} events={events} />;
            case 'week': return <DayOrWeekView date={currentDate} events={events} days={7} />;
            case 'day': return <DayOrWeekView date={currentDate} events={events} days={1} />;
            default: return null;
        }
    };
    

    return (
        <ContentWrapper>
            <div className="p-4">
                <div className="space-y-4">
                    <AddEventModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-light text-gray-800 dark:text-gray-200">Agenda</h2>
                        <Button variant="primary" onClick={() => setIsModalOpen(true)}>
                            <Icons.Plus className="w-4 h-4 mr-2" />
                            ADICIONAR COMPROMISSO
                        </Button>
                    </div>

                    <Card>
                        <CardContent className="p-3 flex justify-between items-center">
                            <div className="flex items-center space-x-2">
                                <Button variant="secondary" className="font-normal" onClick={handleToday}>Hoje</Button>
                                 <Button variant='ghost' className='p-2' onClick={handlePrev}><Icons.ChevronsLeft className="w-5 h-5"/></Button>
                                 <Button variant='ghost' className='p-2' onClick={handleNext}><Icons.ChevronsRight className="w-5 h-5"/></Button>
                                 <h3 className="text-lg font-medium text-gray-700 dark:text-gray-200 ml-4">{renderCurrentDateHeader()}</h3>
                            </div>
                             <div className="flex space-x-1 bg-gray-200 dark:bg-gray-700 p-1 rounded-md">
                                {(['day', 'week', 'month'] as const).map(v => (
                                    <button key={v} onClick={() => setView(v)}
                                        className={cn('px-3 py-1 text-sm rounded-md capitalize', view === v ? 'bg-white dark:bg-gray-800 shadow' : 'text-gray-600 dark:text-gray-300')}>
                                        {v === 'day' ? 'Dia' : v === 'week' ? 'Semana' : 'Mês'}
                                    </button>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {renderCalendar()}
                </div>
            </div>
        </ContentWrapper>
    );
};

export default Agenda;
