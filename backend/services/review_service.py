import chess
from services.stockfish_service import engine_analysis
from chess_logic.classifications import classify_move, count_hanging_pieces

# Profundidade da revisao: mais que o minimo para enxergar taticas curtas, mas
# longe do ANALYSIS_DEPTH da analise pontual (a revisao avalia N+1 posicoes).
REVIEW_DEPTH = 14

# Teto (em centipawns) usado para comparar avaliacoes. Mate vale o teto, entao
# permitir mate conta como erro grave e trocar +30 por +25 nao conta como erro.
MAX_CP = 1000


def _evaluate_position(board):
    """Avalia a posicao na perspectiva das BRANCAS.

    Retorna {"best_move", "cp", "evaluation"} ou None se a engine falhar.
    """
    if board.is_checkmate():
        winner = "b" if board.turn == chess.WHITE else "w"
        return {
            "best_move": "",
            "cp": MAX_CP if winner == "w" else -MAX_CP,
            "evaluation": {"type": "mate", "value": 0, "winner": winner},
        }
    if (board.is_stalemate() or board.is_insufficient_material()
            or board.is_repetition(3) or board.halfmove_clock >= 100):
        return {"best_move": "", "cp": 0, "evaluation": {"type": "cp", "value": 0}}

    top = engine_analysis(board.fen(), depth=REVIEW_DEPTH, multi_pv=1)
    if not top:
        return None

    mate = top[0].get("Mate")
    if mate is not None:
        cp = MAX_CP if mate > 0 else -MAX_CP
        evaluation = {"type": "mate", "value": mate}
    else:
        raw = top[0].get("Centipawn") or 0
        cp = max(-MAX_CP, min(MAX_CP, raw))
        evaluation = {"type": "cp", "value": raw}
    return {"best_move": top[0].get("Move", ""), "cp": cp, "evaluation": evaluation}


def _result_from_board(board, player_color):
    """Resultado final. Usa o board com a pilha de lances, para que a
    repeticao tripla seja detectavel (um FEN sozinho nao guarda isso)."""
    if board.is_checkmate():
        winner = "b" if board.turn == chess.WHITE else "w"
        return ("Vitória" if winner == player_color else "Derrota"), "Xeque-mate"
    if board.is_stalemate():
        return "Empate", "Afogamento (stalemate)"
    if board.is_insufficient_material():
        return "Empate", "Material insuficiente"
    if board.is_repetition(3):
        return "Empate", "Repetição tripla"
    if board.halfmove_clock >= 100:
        return "Empate", "Regra dos 50 lances"
    return "Partida finalizada", ""


def review_game(history: list, player_color: str = 'w', resigned: bool = False):
    """Analisa partida completa com engine persistente e profundidade reduzida."""
    try:
        if not history or len(history) < 2:
            return None
        
        total_moves = len(history)
        player_moves = [m for m in history if m.get('color') == player_color]
        opponent_moves = [m for m in history if m.get('color') != player_color]
        
        captures_by_player = len([m for m in player_moves if m.get('captured')])
        captures_by_opponent = len([m for m in opponent_moves if m.get('captured')])
        
        all_moves_analysis = []
        start_fen = history[0].get('before') or chess.STARTING_FEN
        temp_board = chess.Board(start_fen)

        # Avaliacao da posicao ANTES do lance. O "depois" de um lance e o
        # "antes" do seguinte, entao cada posicao e avaliada uma unica vez.
        before = None

        for i, move in enumerate(history):
            if not move.get('from') or not move.get('to'):
                continue

            uci = move['from'] + move['to'] + (move.get('promotion') or '')
            move_color = move.get('color', '')
            is_player_move = move_color == player_color

            try:
                chess_move = chess.Move.from_uci(uci)
            except (ValueError, TypeError) as e:
                print(f"Lance com UCI invalido '{uci}': {e}")
                continue

            if chess_move not in temp_board.legal_moves:
                print(f"Lance '{uci}' nao e legal na posicao atual, ignorado")
                continue

            try:
                if before is None:
                    before = _evaluate_position(temp_board)
            except Exception as e:
                print(f"Erro ao avaliar posicao antes do lance {i} ({uci}): {e}")

            # Detecta sacrificio: quantas pecas proprias (valor >= 3)
            # ficaram penduradas APOS o lance, vs antes.
            mover_chess_color = temp_board.turn
            hanging_before = count_hanging_pieces(temp_board, mover_chess_color)
            temp_board.push(chess_move)
            hanging_after = count_hanging_pieces(temp_board, mover_chess_color)
            is_sacrifice = hanging_after > hanging_before

            try:
                after = _evaluate_position(temp_board)
            except Exception as e:
                print(f"Erro ao analisar lance {i} ({uci}): {e}")
                after = None

            if before is None or after is None:
                before = after
                continue

            best_move = before["best_move"]
            sign = 1 if mover_chess_color == chess.WHITE else -1
            # Ganho aparente e so ruido de profundidade: nunca e perda.
            cp_loss = max(0, sign * (before["cp"] - after["cp"]))
            if uci == best_move or temp_board.is_checkmate():
                cp_loss = 0
                if temp_board.is_checkmate():
                    best_move = uci  # qualquer mate e o melhor lance

            category = classify_move(uci, best_move, cp_loss, is_player_move, is_sacrifice)

            all_moves_analysis.append({
                'move_number': i + 1, 'move_uci': uci,
                'move_san': move.get('san', uci), 'best_move': best_move,
                'cp_loss': cp_loss, 'category': category,
                'evaluation': after["evaluation"],
                'is_player_move': is_player_move, 'color': move_color,
            })
            before = after

        if resigned:
            result, result_reason = "Derrota", "Desistência"
        else:
            result, result_reason = _result_from_board(temp_board, player_color)

        # Estatísticas
        player_analysis = [m for m in all_moves_analysis if m.get('is_player_move')]
        mistakes = [m for m in player_analysis if m['category'] in ['mistake', 'blunder', 'inaccuracy']]
        
        brilliant = len([m for m in player_analysis if m['category'] == 'brilliant'])
        best_moves = len([m for m in player_analysis if m['category'] == 'best'])
        excellent = len([m for m in player_analysis if m['category'] == 'excellent'])
        good = len([m for m in player_analysis if m['category'] == 'good'])
        inaccuracies = len([m for m in player_analysis if m['category'] == 'inaccuracy'])
        mistake_count = len([m for m in player_analysis if m['category'] == 'mistake'])
        blunders = len([m for m in player_analysis if m['category'] == 'blunder'])
        
        total_player_moves = len(player_analysis)
        bad_moves = inaccuracies + mistake_count + blunders
        accuracy = round(((total_player_moves - bad_moves) / max(total_player_moves, 1)) * 100, 1)
        
        stats = {
            'total_moves': total_moves, 'captures_by_player': captures_by_player,
            'captures_by_opponent': captures_by_opponent, 'accuracy': accuracy,
            'brilliant': brilliant, 'best_moves': best_moves, 'excellent': excellent,
            'good': good, 'inaccuracies': inaccuracies, 'mistakes': mistake_count,
            'blunders': blunders, 'grave_mistakes': blunders, 'moderate_mistakes': mistake_count,
        }
        
        if result == "Vitória":
            summary = f"Resumo: Você venceu com {accuracy}% de precisão! Destaque: Boa efetividade nos lances. Melhoria: Continue praticando táticas para reduzir imprecisões."
        elif result == "Derrota":
            summary = f"Resumo: Derrota com {accuracy}% de precisão. Destaque: Você teve {best_moves} melhores lances. Melhoria: Foque em evitar erros graves - você teve {blunders} blunders."
        else:
            summary = f"Resumo: Partida equilibrada com {accuracy}% de precisão. Destaque: {excellent} lances excelentes. Melhoria: Revise os erros para evoluir."
        
        return {
            'result': result, 'result_reason': result_reason,
            'stats': stats, 'mistakes': mistakes, 'summary': summary,
            'all_moves': all_moves_analysis,
        }
    
    except Exception as e:
        print(f"Erro na revisão: {e}")
        import traceback
        traceback.print_exc()
        return None