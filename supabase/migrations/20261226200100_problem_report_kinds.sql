create type public.problem_report_sort as enum ('newest', 'oldest');
alter type public.search_kind add value 'problem_report';
alter type public.waiting_kind add value 'problem_report';
