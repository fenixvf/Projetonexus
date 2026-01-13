import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertUserSchema, type InsertUser } from "@shared/schema";
import { useLogin, useRegister } from "@/hooks/use-auth";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Lock, Fingerprint } from "lucide-react";
import { motion } from "framer-motion";

export default function AuthPage() {
  const loginMutation = useLogin();
  const registerMutation = useRegister();

  const form = useForm<InsertUser>({
    resolver: zodResolver(insertUserSchema),
    defaultValues: { username: "", password: "" },
  });

  const onSubmit = (data: InsertUser, isLogin: boolean) => {
    if (isLogin) {
      loginMutation.mutate(data);
    } else {
      registerMutation.mutate(data);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-background">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <Shield className="w-16 h-16 mx-auto text-primary mb-4 drop-shadow-[0_0_15px_rgba(6,182,212,0.5)]" />
          <h1 className="text-4xl font-display font-bold tracking-widest text-foreground text-shadow-glow">
            NEXUS PROTOCOL
          </h1>
          <p className="text-muted-foreground mt-2 font-mono text-sm tracking-wider">
            SECURE ACCESS TERMINAL v9.0
          </p>
        </div>

        <Card className="bg-black/40 border-primary/20 backdrop-blur-md shadow-[0_0_50px_-12px_rgba(6,182,212,0.1)]">
          <CardHeader>
            <CardTitle className="text-center font-display tracking-widest text-xl">AUTHENTICATION REQUIRED</CardTitle>
            <CardDescription className="text-center font-mono text-xs">
              Please identify yourself to proceed to crew quarters.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-black/40 mb-6">
                <TabsTrigger value="login" className="font-display tracking-wider data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">ACCESS</TabsTrigger>
                <TabsTrigger value="register" className="font-display tracking-wider data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">ENLIST</TabsTrigger>
              </TabsList>
              
              <Form {...form}>
                <form className="space-y-4">
                  <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-mono text-xs uppercase text-primary">Identity Key</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Fingerprint className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="USERNAME" {...field} className="pl-9 bg-black/20 border-white/10 focus-visible:border-primary/50" />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-mono text-xs uppercase text-primary">Passcode</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input type="password" placeholder="••••••••" {...field} className="pl-9 bg-black/20 border-white/10 focus-visible:border-primary/50" />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <TabsContent value="login" className="mt-4">
                    <Button 
                      type="button" 
                      className="w-full font-bold" 
                      size="lg"
                      onClick={form.handleSubmit((d) => onSubmit(d, true))}
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? "AUTHENTICATING..." : "INITIATE LOGIN"}
                    </Button>
                  </TabsContent>

                  <TabsContent value="register" className="mt-4">
                    <Button 
                      type="button" 
                      className="w-full font-bold" 
                      variant="secondary"
                      size="lg"
                      onClick={form.handleSubmit((d) => onSubmit(d, false))}
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? "REGISTERING..." : "CREATE PROFILE"}
                    </Button>
                  </TabsContent>
                </form>
              </Form>
            </Tabs>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
