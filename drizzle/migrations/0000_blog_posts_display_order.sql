ALTER TABLE public.blog_posts ADD COLUMN display_order integer NOT NULL DEFAULT 0;
UPDATE public.blog_posts b SET display_order = s.rn FROM (SELECT id, row_number() OVER (ORDER BY date DESC, created_at DESC) AS rn FROM public.blog_posts) s WHERE s.id = b.id;
CREATE INDEX IF NOT EXISTS blog_posts_display_order_idx ON public.blog_posts (display_order);
CREATE INDEX IF NOT EXISTS projects_display_order_idx ON public.projects (display_order);