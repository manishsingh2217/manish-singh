import { motion, useInView } from 'framer-motion';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { usePersonalInfo } from '@/hooks/useCMSData';
import { Mail, Phone, MapPin, Send } from 'lucide-react';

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
      className="space-y-6" 
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6 }}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-secondary/50 flex items-center justify-center">
          <Mail className="w-5 h-5 text-primary" />
        </div>
        <h2 className="text-xl font-display font-semibold">Contact</h2>
      </div>

      <div className="glass-card rounded-xl p-6 space-y-6">
        <h3 className="text-2xl font-display font-bold text-center">Let's Get in Touch!</h3>

        {personalInfo?.email && (
          <motion.a
            href={`mailto:${personalInfo.email}`}
            initial={{ opacity: 0, y: 12 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.15 }}
            whileHover={{ y: -3 }}
            className="group relative block overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-secondary/30 to-transparent p-5 sm:p-6 transition-colors hover:border-primary/50"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/20 blur-3xl transition-opacity duration-500 opacity-60 group-hover:opacity-100" />
            <div className="relative flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 ring-1 ring-primary/30 transition-transform duration-300 group-hover:scale-105">
                <Mail className="h-6 w-6 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground">Email me at</p>
                <p className="mt-1 break-all text-base sm:text-lg font-medium text-foreground">
                  {personalInfo.email}
                </p>
              </div>
              <span className="hidden sm:flex items-center gap-2 text-sm text-primary opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                Write <Send className="h-4 w-4" />
              </span>
            </div>
          </motion.a>
        )}



        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
            <Input 
              placeholder="Your Name" 
              required 
              className="bg-secondary/30 border-border/50"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              maxLength={100}
              disabled={isSubmitting}
            />
            <Input 
              type="email" 
              placeholder="Your Email" 
              required 
              className="bg-secondary/30 border-border/50"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              disabled={isSubmitting}
            />
          </div>
          <Textarea 
            placeholder="Your Message" 
            rows={4} 
            required 
            className="bg-secondary/30 border-border/50"
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            maxLength={2000}
            disabled={isSubmitting}
          />
          <Button 
            type="submit" 
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              "Sending..."
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Send Message
              </>
            )}
          </Button>
        </form>
      </div>
    </motion.section>
  );
};

export default ContactSection;
