import { motion, useInView } from 'framer-motion';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { usePersonalInfo } from '@/hooks/useCMSData';
import { Mail, Send, ArrowRight } from 'lucide-react';

const ContactSection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const { data: personalInfo } = usePersonalInfo();
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    const name = formData.name.trim();
    const email = formData.email.trim();
    const message = formData.message.trim();
    
    if (!name || !email || !message) {
      toast.error("Please fill in all fields");
      return;
    }
    
    if (name.length > 100) {
      toast.error("Name must be less than 100 characters");
      return;
    }
    
    if (message.length > 2000) {
      toast.error("Message must be less than 2000 characters");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('send-contact-email', {
        body: { name, email, message },
      });

      if (error) {
        console.error('Supabase function error:', error);
        throw new Error(error.message || 'Failed to send message');
      }

      // Check for success response from the edge function
      if (data?.success) {
        toast.success("Message sent successfully! I'll get back to you soon.");
        setFormData({ name: '', email: '', message: '' });
      } else if (data?.error) {
        throw new Error(data.error);
      } else {
        throw new Error('Unexpected response from server');
      }
    } catch (error: any) {
      console.error('Error sending message:', error);
      toast.error(error.message || "Failed to send message. Please try again or email me directly.");
    } finally {
      setIsSubmitting(false);
    }
  };




  return (
    <motion.section
      id="contact"
      className="scroll-mt-24"
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6 }}
    >
      <div className="glass-panel rounded-[2rem] sm:rounded-[2.5rem] grid grid-cols-1 lg:grid-cols-12">
        <div className="amber-orb -top-24 -left-24 h-72 w-72" />
        <div className="amber-orb-soft -bottom-24 -right-24 h-72 w-72" />

        {/* Left — invitation */}
        <div className="relative z-10 lg:col-span-5 p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-10 border-b lg:border-b-0 lg:border-r border-foreground/5">
          <div>
            <span className="eyebrow mb-6">Get in touch</span>
            <h2 className="mt-6 text-3xl sm:text-4xl lg:text-5xl font-display font-bold leading-[1.05] tracking-tight text-foreground">
              Let's build{' '}
              <span className="text-amber-gradient">something</span> great.
            </h2>
            <p className="mt-5 text-muted-foreground/80 text-base leading-relaxed max-w-sm">
              Have a project in mind, or just want to talk data? Drop me a line.
            </p>
          </div>

          {personalInfo?.email && (
            <div className="group">
              <p className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground/70 mb-2">
                Email me directly
              </p>
              <a
                href={`mailto:${personalInfo.email}`}
                className="flex w-full items-center gap-3 rounded-2xl border border-foreground/10 bg-foreground/[0.03] px-4 py-3 text-[0.8rem] sm:text-sm font-medium text-foreground transition-colors duration-300 hover:border-primary/40 hover:text-primary"
              >
                <Mail className="h-4 w-4 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 leading-relaxed [overflow-wrap:anywhere]">{personalInfo.email}</span>
                <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
              </a>
            </div>
          )}
        </div>

        {/* Right — form */}
        <div className="relative z-10 lg:col-span-7 p-7 sm:p-10 lg:p-12">
          <form onSubmit={handleSubmit} className="space-y-7">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              <div className="group">
                <label className="block text-[0.65rem] font-medium uppercase tracking-[0.2em] text-muted-foreground/70 mb-2 transition-colors group-focus-within:text-primary">
                  Full name
                </label>
                <Input
                  placeholder="John Doe"
                  required
                  className="field-underline"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  maxLength={100}
                  disabled={isSubmitting}
                />
              </div>
              <div className="group">
                <label className="block text-[0.65rem] font-medium uppercase tracking-[0.2em] text-muted-foreground/70 mb-2 transition-colors group-focus-within:text-primary">
                  Email address
                </label>
                <Input
                  type="email"
                  placeholder="john@company.com"
                  required
                  className="field-underline"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="group">
              <label className="block text-[0.65rem] font-medium uppercase tracking-[0.2em] text-muted-foreground/70 mb-2 transition-colors group-focus-within:text-primary">
                Message
              </label>
              <Textarea
                placeholder="Tell me about your project..."
                rows={4}
                required
                className="field-underline resize-none"
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                maxLength={2000}
                disabled={isSubmitting}
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="group relative w-full sm:w-auto overflow-hidden rounded-2xl bg-primary px-10 py-6 text-base font-bold text-primary-foreground transition-transform hover:bg-primary active:scale-95"
              >
                <span className="pointer-events-none absolute left-0 top-0 -mt-1 h-48 w-48 -translate-x-8 -translate-y-24 rotate-45 bg-primary-foreground/20 transition-transform duration-500 ease-out group-hover:translate-x-0" />
                <span className="relative flex items-center gap-2">
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                  <Send className="h-4 w-4" />
                </span>
              </Button>
            </div>
          </form>
        </div>
      </div>
    </motion.section>
  );
};


export default ContactSection;
