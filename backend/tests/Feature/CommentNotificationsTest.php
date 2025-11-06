<?php

namespace Tests\Feature;

use App\Models\AppNotification;
use App\Models\Comment;
use App\Models\LegalCase;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class CommentNotificationsTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenant;
    private User $author;
    private User $recipient;
    private LegalCase $case;

    protected function setUp(): void
    {
        parent::setUp();

        $this->tenant = Tenant::create([
            'id' => (string) Str::uuid(),
            'name' => 'Tenant Teste',
            'slug' => 'tenant-teste',
        ]);

        $this->author = User::factory()->create([
            'tenant_id' => $this->tenant->id,
            'role' => User::ROLE_LAWYER,
        ]);

        $this->recipient = User::factory()->create([
            'tenant_id' => $this->tenant->id,
            'role' => User::ROLE_ADMIN,
        ]);

        $this->case = LegalCase::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $this->tenant->id,
            'title' => 'Processo Exemplo',
            'case_number' => '123456',
            'client' => 'Cliente XPTO',
            'court' => 'Vara Única',
            'action' => 'Ação Teste',
            'status' => 'Ativo',
            'last_update' => now(),
            'parties' => ['author' => 'Autor', 'defendant' => 'Réu'],
            'value' => 1000,
            'created_date' => now()->toDateString(),
            'distributed_date' => now()->toDateString(),
            'responsible' => 'Responsável',
        ]);
    }

    public function test_reply_to_comment_creates_notification(): void
    {
        $parent = Comment::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $this->tenant->id,
            'user_id' => $this->recipient->id,
            'commentable_type' => LegalCase::class,
            'commentable_id' => $this->case->id,
            'body' => 'Comentário inicial',
        ]);

        $response = $this->actingAs($this->author, 'api')->postJson(
            "/api/cases/{$this->case->id}/comments",
            [
                'body' => 'Resposta ao comentário',
                'parent_id' => $parent->id,
            ]
        );

        $response->assertCreated();

        $notification = AppNotification::where('user_id', $this->recipient->id)->latest()->first();

        $this->assertNotNull($notification);
        $this->assertSame('processo', $notification->type);
        $this->assertSame(
            sprintf('%s respondeu ao seu comentário em %s.', $this->author->name, $this->case->title),
            $notification->message
        );
        $this->assertSame('/app/processos/'.$this->case->id, $notification->action_url);
    }

    public function test_mentions_in_comment_create_notifications(): void
    {
        $body = sprintf('Olá @%s, veja isto!', $this->recipient->mention_alias);

        $response = $this->actingAs($this->author, 'api')->postJson(
            "/api/cases/{$this->case->id}/comments",
            [
                'body' => $body,
            ]
        );

        $response->assertCreated();

        $notification = AppNotification::where('user_id', $this->recipient->id)->latest()->first();

        $this->assertNotNull($notification);
        $this->assertSame('processo', $notification->type);
        $this->assertSame(
            sprintf('%s mencionou você em um comentário sobre %s.', $this->author->name, $this->case->title),
            $notification->message
        );
        $this->assertSame('/app/processos/'.$this->case->id, $notification->action_url);
    }

    public function test_comment_reaction_creates_notification(): void
    {
        $comment = Comment::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $this->tenant->id,
            'user_id' => $this->recipient->id,
            'commentable_type' => LegalCase::class,
            'commentable_id' => $this->case->id,
            'body' => 'Comentário para reagir',
        ]);

        $response = $this->actingAs($this->author, 'api')->postJson(
            "/api/comments/{$comment->id}/react",
            [
                'emoji' => '👍',
            ]
        );

        $response->assertOk();

        $notification = AppNotification::where('user_id', $this->recipient->id)->latest()->first();

        $this->assertNotNull($notification);
        $this->assertSame('processo', $notification->type);
        $this->assertSame(
            sprintf('%s reagiu ao seu comentário em %s com 👍.', $this->author->name, $this->case->title),
            $notification->message
        );
        $this->assertSame('/app/processos/'.$this->case->id, $notification->action_url);
    }
}
