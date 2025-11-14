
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
        case 'Audiência': return 'bg-red-400 text-red-800 dark:bg-red-900/50 dark:text-red-200 dark:border-red-700';
        case 'Prazo': return 'bg-yellow-400 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200 dark:border-yellow-700';
        case 'Reunião': return 'bg-blue-400 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200 dark:border-blue-700';
        case 'Pessoal': return 'bg-green-400 text-green-800 dark:bg-green-900/50 dark:text-green-200 dark:border-green-700';
        default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600';
    }
};

// --- Add/Edit Event Modal Component ---
const AddEventModal: FC<{ isOpen: boolean, onClose: () => void }> = ({ isOpen, onClose }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-2 sm:p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
                <div className="p-3 sm:p-4 border-b dark:border-gray-700 flex justify-between items-center sticky top-0 bg-white dark:bg-gray-800 z-10">
                    <h3 className="text-base sm:text-lg font-medium dark:text-gray-200">Adicionar Compromisso</h3>
                    <Button variant="ghost" size="sm" className="p-1 h-auto" onClick={onClose}><Icons.X className="w-5 h-5"/></Button>
                </div>
                <div className="p-3 sm:p-4 space-y-3 sm:space-y-4">
                     <div>
                        <label className="text-sm font-medium dark:text-gray-300">Título</label>
                        <input type="text" className="w-full mt-1 border border-gray-300 rounded-md px-3 py-2 text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200" />
                    </div>
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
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
                <div className="p-3 sm:p-4 border-t dark:border-gray-700 flex flex-col sm:flex-row justify-end gap-2 sm:gap-0 sm:space-x-2 sticky bottom-0 bg-white dark:bg-gray-800">
                    <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">Cancelar</Button>
                    <Button variant="primary" className="w-full sm:w-auto">Salvar</Button>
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
        
        // Previous month days
        const prevMonth = new Date(date.getFullYear(), date.getMonth() - 1, 0);
        const daysInPrevMonth = prevMonth.getDate();
        for (let i = firstDay - 1; i >= 0; i--) {
            const day = daysInPrevMonth - i;
            days.push(
                <div key={`prev-${day}`} className="border-r border-b dark:border-gray-700 p-1 sm:p-2 min-h-[80px] sm:min-h-[120px] flex flex-col">
                    <span className="font-medium mb-1 sm:mb-2 text-xs sm:text-sm text-gray-400 dark:text-gray-600">
                        {day}
                    </span>
                </div>
            );
        }
        
        // Current month days
        for (let day = 1; day <= daysInMonth; day++) {
            const currentDate = new Date(date.getFullYear(), date.getMonth(), day);
            const isToday = areDatesOnSameDay(currentDate, today);
            const dayEvents = events.filter(e => areDatesOnSameDay(new Date(e.start), currentDate)).sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
            
            days.push(
                <div key={day} className="border-r border-b dark:border-gray-700 p-1 sm:p-2 min-h-[80px] sm:min-h-[120px] flex flex-col">
                    <span className={cn("font-medium mb-1 sm:mb-2 text-xs sm:text-sm", isToday ? "bg-brand-blue text-white rounded-full w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center text-xs sm:text-sm" : "text-gray-600 dark:text-gray-300")}>
                        {day}
                    </span>
                    <div className="space-y-0.5 sm:space-y-1 overflow-y-auto flex-1">
                        {dayEvents.map(event => (
                            <div key={event.id} className={cn("text-[10px] sm:text-xs p-0.5 sm:p-1 rounded border", getEventTypeClasses(event.type))}>
                                <p className="font-semibold truncate">{event.title}</p>
                            </div>
                        ))}
                    </div>
                </div>
            );
        }
        
        // Next month days to fill the grid (42 cells total for 6 weeks)
        const totalCells = 42;
        const remainingCells = totalCells - days.length;
        for (let day = 1; day <= remainingCells; day++) {
            days.push(
                <div key={`next-${day}`} className="border-r border-b dark:border-gray-700 p-1 sm:p-2 min-h-[80px] sm:min-h-[120px] flex flex-col">
                    <span className="font-medium mb-1 sm:mb-2 text-xs sm:text-sm text-gray-400 dark:text-gray-600">
                        {day}
                    </span>
                </div>
            );
        }
        
        return days;
    }, [date, events]);

    const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

    return (
        <div className='bg-white dark:bg-gray-800 rounded-lg overflow-x-auto border-1 border-gray-200 dark:border-gray-700'>
            <div className="min-w-[600px]">
                <div className="grid grid-cols-7 text-center font-semibold text-xs sm:text-sm text-gray-700 dark:text-gray-300 border-t border-l dark:border-gray-700">
                    {weekDays.map(day => <div key={day} className="p-1.5 sm:p-2 border-r border-b dark:border-gray-700">{day}</div>)}
                </div>
                <div className="grid grid-cols-7 border-l dark:border-gray-700">
                    {calendarDays}
                </div>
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
        <div className={cn(
            "grid overflow-x-auto",
            days === 7 ? "grid-cols-1 sm:grid-cols-7 min-w-full sm:min-w-0" : "grid-cols-1"
        )}>
            {weekDays.map((day, index) => {
                 const dayEvents = events
                    .filter(e => areDatesOnSameDay(new Date(e.start), day))
                    .sort((a,b) => new Date(a.start).getTime() - new Date(b.start).getTime());
                return (
                    <div key={index} className={cn(
                        "border-b dark:border-gray-700",
                        days === 7 && "sm:border-r dark:sm:border-gray-700"
                    )}>
                        <div className="text-center p-2 sm:p-3 border-b dark:border-gray-700">
                            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">{day.toLocaleDateString('pt-BR', { weekday: 'short' })}</p>
                            <p className={cn("text-lg sm:text-2xl font-bold", areDatesOnSameDay(day, today) && "text-brand-blue")}>{day.getDate()}</p>
                        </div>
                        <div className="p-2 sm:p-3 space-y-2 min-h-[200px] sm:min-h-[400px]">
                            {dayEvents.length > 0 ? dayEvents.map(event => (
                                <div key={event.id} className={cn("p-2 sm:p-3 rounded border-l-4", getEventTypeClasses(event.type))}>
                                    <p className="font-semibold text-xs sm:text-sm">{event.title}</p>
                                    <p className="text-[10px] sm:text-xs text-gray-600 dark:text-gray-400">
                                        {new Date(event.start).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} - {new Date(event.end).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                    {event.relatedCase && <p className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center"><Icons.Case className="w-3 h-3 mr-1"/> {event.relatedCase}</p>}
                                </div>
                            )) : <p className="text-xs sm:text-sm text-gray-400 dark:text-gray-500 text-center pt-5 sm:pt-10">Sem eventos</p>}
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
            <div className="p-2 sm:p-4">
                <div className="space-y-3 sm:space-y-4">
                    <AddEventModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                        <h2 className="heading-2 text-xl sm:text-2xl">Agenda</h2>
                        <Button variant="primary" onClick={() => setIsModalOpen(true)} className="w-full sm:w-auto">
                            <Icons.Plus className="w-4 h-4 mr-2" />
                            <span className="hidden sm:inline">ADICIONAR COMPROMISSO</span>
                            <span className="sm:hidden">ADICIONAR</span>
                        </Button>
                    </div>

                    <Card className="dark:bg-[#1C222D] shadow-none border-0">
                        <CardContent className="py-2 sm:py-3 px-2 sm:px-0">
                            <div className="flex flex-col sm:grid sm:grid-cols-3 gap-3 sm:gap-0 sm:items-center">
                                <div className="flex items-center justify-center sm:justify-start gap-2 order-2 sm:order-1">
                                    <Button variant="secondary" className="font-normal dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 text-sm sm:text-base px-6" onClick={handleToday}>Hoje</Button>
                                </div>
                                <div className="flex items-center justify-center gap-2 sm:gap-4 order-1 sm:order-2">
                                    <button
                                        type="button"
                                        onClick={handlePrev}
                                        className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-brand-blue text-white shadow-sm hover:opacity-90"
                                        aria-label="Anterior"
                                    >
                                        <Icons.ChevronsLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                    </button>
                                    <h3 className="text-base sm:text-xl font-extrabold text-gray-800 dark:text-gray-100 text-center px-2">
                                        {renderCurrentDateHeader()}
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={handleNext}
                                        className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-brand-blue text-white shadow-sm hover:opacity-90"
                                        aria-label="Próximo"
                                    >
                                        <Icons.ChevronsRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                    </button>
                                </div>
                                <div className="flex items-center justify-center sm:justify-end order-3">
                                    <div className="inline-flex items-center gap-0.5 sm:gap-1 rounded-md bg-[#EEEAF5] px-2 sm:px-1 py-0.5 sm:py-1 text-xs sm:text-sm dark:bg-gray-800">
                                        {(['day', 'week', 'month'] as const).map(v => (
                                            <button
                                                key={v}
                                                onClick={() => setView(v)}
                                                className={cn(
                                                    'px-2 sm:px-3 py-1 rounded-md capitalize transition-colors',
                                                    view === v
                                                        ? 'bg-gray-100 shadow-lg text-gray-900 dark:bg-gray-700 dark:text-gray-100'
                                                        : 'text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-gray-100'
                                                )}
                                            >
                                                {v === 'day' ? 'Dia' : v === 'week' ? 'Semana' : 'Mês'}
                                            </button>
                                        ))}
                                    </div>
                                </div>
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
